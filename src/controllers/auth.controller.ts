/*
 * Copyright 2022 SpinalCom - www.spinalcom.com
 * 
 * This file is part of SpinalCore.
 * 
 * Please read all of the following terms and conditions
 * of the Free Software license Agreement ("Agreement")
 * carefully.
 * 
 * This Agreement is a legally binding contract between
 * the Licensee (as defined below) and SpinalCom that
 * sets forth the terms and conditions that govern your
 * use of the Program. By installing and/or using the
 * Program, you agree to abide by all the terms and
 * conditions stated or referenced herein.
 * 
 * If you do not agree to abide by these terms and
 * conditions, do not demonstrate your acceptance and do
 * not install or use the Program.
 * You should have received a copy of the license along
 * with this file. If not, see
 * <http://resources.spinalcom.com/licenses.pdf>.
 */

import { AuthentificationService, TokenService } from "../services";
import * as express from "express";
import { HTTP_CODES, SECURITY_MESSAGES, SECURITY_NAME } from "../constant";
import { Body, Route, Tags, Controller, Post, Get, Put, Delete, Security, Request } from "tsoa";
import { IAdmin, IAdminCredential, IAppCredential, IApplicationToken, IOAuth2Credential, IPamCredential, IPamInfo, IUserCredential, IUserToken } from "../interfaces";
import { checkIfItIsAdmin, checkIfItIsAuthPlateform, expressAuthentication } from "../security/authentication";
import { AuthError, OtherError } from "../security/AuthError";
import { getToken } from "../security/utils";
import { getAuthCookieName, clearSessionCookie, isAllowedBrowserOrigin, setSessionCookie } from "../security/session";
import * as globalCache from "global-cache";

/** the session data sent to the browser: never the token itself, which stays in the httpOnly cookie */
function withoutToken(data: any): any {
    if (!data || typeof data !== "object") return data;
    const { token, ...rest } = data;
    return rest;
}

const serviceInstance = AuthentificationService.getInstance();

/** The credential of the registered auth platform as the admin UI may see it: never the platform token. */
function publicPamCredential(credential: any): IPamCredential {
    if (!credential || typeof credential !== "object") return credential;
    const { tokenPamToAdmin, TokenBosAdmin, token, ...visible } = credential;
    return visible;
}

@Route("/api/v1/pam")
@Tags("Auth")
export class AuthController extends Controller {

    public constructor() {
        super();
    }

    /**
     * Opens a browser session with a user name and password (admin login of the portal): the token
     * goes into the httpOnly session cookie only.
     */
    @Security(SECURITY_NAME.all)
    @Post("/session/login")
    public async createSession(@Request() req: express.Request, @Body() credential: IUserCredential): Promise<any> {
        this.setHeader("Cache-Control", "no-store");
        try {
            const { code, data }: any = await serviceInstance.authenticate(credential);
            if (code === HTTP_CODES.TOO_MANY_REQUESTS) {
                this.setStatus(code);
                return { code, message: data };
            }
            if (code !== HTTP_CODES.OK || typeof data === "string" || !data?.token) {
                this.setStatus(HTTP_CODES.UNAUTHORIZED);
                return { code: HTTP_CODES.UNAUTHORIZED, message: "Invalid credentials" };
            }

            setSessionCookie(req, req.res!, data.token, data.expieredToken);
            this.setStatus(HTTP_CODES.OK);
            return { code: HTTP_CODES.OK, data: withoutToken(data) };
        } catch (_error) {
            this.setStatus(HTTP_CODES.UNAUTHORIZED);
            return { code: HTTP_CODES.UNAUTHORIZED, message: "Invalid credentials" };
        }
    }

    /** The session of the browser (session cookie): its user data, without the token. */
    @Security(SECURITY_NAME.all)
    @Get("/session")
    public async getSession(@Request() req: express.Request): Promise<any> {
        this.setHeader("Cache-Control", "no-store");
        try {
            const token = getToken(req);
            const tokenInfo: any = token && await TokenService.getInstance().tokenIsValid(token);
            if (!tokenInfo) throw new AuthError(SECURITY_MESSAGES.INVALID_TOKEN);

            setSessionCookie(req, req.res!, token, tokenInfo.expieredToken);
            this.setStatus(HTTP_CODES.OK);
            return { code: HTTP_CODES.OK, data: withoutToken(tokenInfo) };
        } catch (error) {
            if (error instanceof OtherError) { // Auth does not answer: the session may still be good
                this.setStatus(error.code);
                return { code: error.code, message: error.message };
            }
            clearSessionCookie(req, req.res!);
            this.setStatus(HTTP_CODES.UNAUTHORIZED);
            return { code: HTTP_CODES.UNAUTHORIZED, message: SECURITY_MESSAGES.INVALID_TOKEN };
        }
    }

    @Security(SECURITY_NAME.all)
    @Post("/session/logout")
    public async closeSession(@Request() req: express.Request): Promise<{ message: string }> {
        const token = getToken(req);
        const deleted = token ? await TokenService.getInstance().deleteToken(token) : false;
        if (token) globalCache.delete(token);
        clearSessionCookie(req, req.res!);
        this.setStatus(HTTP_CODES.OK);
        return { message: deleted ? "Session closed" : "No session" };
    }

    @Security(SECURITY_NAME.all)
    @Post("/auth")
    public async authenticate(@Request() req: express.Request, @Body() credential: IUserCredential | IAppCredential | IOAuth2Credential): Promise<string | IApplicationToken | IUserToken | { message: string }> {
        try {
            // the token is returned in the response: for servers and applications, never for a browser
            if (req.headers.origin) {
                this.setStatus(HTTP_CODES.FORBIDDEN);
                return { message: "Browser clients must use /api/v1/pam/session/login" };
            }
            const { code, data } = await serviceInstance.authenticate(credential);
            this.setStatus(code);
            return data;
        } catch (error) {
            this.setStatus(error.code || HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }

    @Post("/consume/code")
    public async consumeCodeUnique(@Request() req: express.Request, @Body() data: { code: string }): Promise<string | IApplicationToken | IUserToken | { message: string }> {
        try {
            if (req.headers.origin) {
                this.setStatus(HTTP_CODES.FORBIDDEN);
                return { message: "Token responses are not available to browser clients" };
            }
            const resp = await serviceInstance.consumeCodeUnique(data.code);
            this.setStatus(HTTP_CODES.OK);
            return resp;
        } catch (error) {
            this.setStatus(error.code || HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }




    @Security(SECURITY_NAME.bearerAuth)
    @Post("/register_admin")
    public async registerPamInAuthPlatform(@Request() req: express.Request, @Body() data: IAdmin): Promise<IPamCredential | { message: string }> {
        try {
            const isAdmin = await checkIfItIsAdmin(req);
            if (!isAdmin) throw new AuthError(SECURITY_MESSAGES.UNAUTHORIZED);

            const registeredData = await serviceInstance.registerPamInAuthPlatform(data.urlAdmin, data.clientId, data.clientSecret);
            await serviceInstance.sendPamInfoToAuth();
            this.setStatus(HTTP_CODES.OK)
            return publicPamCredential(registeredData);
        } catch (error) {
            this.setStatus(error.code || HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }

    @Security(SECURITY_NAME.bearerAuth)
    @Post("/update_platform_token")
    public async updatePamTokenInAuthPlatform(@Request() req: express.Request): Promise<{ code: number; message: string } | { message: string }> {
        try {
            const isAdmin = await checkIfItIsAdmin(req);
            if (!isAdmin) throw new AuthError(SECURITY_MESSAGES.UNAUTHORIZED);

            await serviceInstance.updatePamTokenInAuthPlatform(); // the new token stays in the API

            this.setStatus(HTTP_CODES.OK)
            return { code: HTTP_CODES.OK, message: "platform token renewed" };
        } catch (error) {
            this.setStatus(error.code || HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }

    @Security(SECURITY_NAME.bearerAuth)
    @Get("/get_pam_to_auth_credential")
    public async getBosToAdminCredential(@Request() req: express.Request): Promise<IPamCredential | { message: string }> {
        try {
            const isAdmin = await checkIfItIsAdmin(req);
            if (!isAdmin) throw new AuthError(SECURITY_MESSAGES.UNAUTHORIZED);


            const bosCredential = await serviceInstance.getPamCredentials();
            if (bosCredential) {
                this.setStatus(HTTP_CODES.OK)
                return publicPamCredential(bosCredential);
            }
            this.setStatus(HTTP_CODES.NOT_FOUND)
            return { message: "No admin registered" };
        } catch (error) {
            this.setStatus(error.code || HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message }
        }
    }


    @Security(SECURITY_NAME.bearerAuth)
    @Delete("/delete_admin")
    public async deleteAdmin(@Request() req: express.Request,): Promise<{ message: string }> {
        try {
            const isAdmin = await checkIfItIsAdmin(req);
            if (!isAdmin) throw new AuthError(SECURITY_MESSAGES.UNAUTHORIZED);


            const deleted = await serviceInstance.disconnectPamFromAuthPlateform();
            const status = deleted ? HTTP_CODES.OK : HTTP_CODES.BAD_REQUEST;
            const message = deleted ? "deleted with success" : "something went wrong, please check your input data";
            this.setStatus(status);
            return { message };
        } catch (error) {
            this.setStatus(error.code || HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }

    @Security(SECURITY_NAME.bearerAuth)
    @Get("/get_admin_to_pam_credential")
    public async getAdminCredential(@Request() req: express.Request): Promise<IAdminCredential | { message: string }> {
        try {
            const isAdmin = await checkIfItIsAdmin(req);
            if (!isAdmin) throw new AuthError(SECURITY_MESSAGES.UNAUTHORIZED);


            const adminCredential = await serviceInstance.getAuthCredentials();
            if (adminCredential) {
                this.setStatus(HTTP_CODES.OK)
                return adminCredential;
            }


            this.setStatus(HTTP_CODES.NOT_FOUND)
            return { message: "No admin registered" };
        } catch (error) {
            this.setStatus(error.code || HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }

    @Security(SECURITY_NAME.all)
    @Put("/update_data")
    public async syncDataToAdmin(@Request() req: express.Request): Promise<{ message: string }> {
        return syncDataToAuth(this, req);
    }

    /** Called by Auth (signed AuthPlatform): the session cookie name, and whether the portal clientUrl is allowed. */
    @Security(SECURITY_NAME.all)
    @Get("/get_bos_cookie_name")
    public async getAuthCookieName(@Request() req: express.Request): Promise<{ name: string; clientUrl: string } | { message: string }> {
        return getLoginConfig(this, req);
    }

    /**
     * Saves the platform client secret (given by Auth with the clientId): this API renews its
     * platform token with it. For a PAM registered before this version, or after a rotation in Auth.
     */
    @Security(SECURITY_NAME.bearerAuth)
    @Put("/auth_platform_client_secret")
    public async savePlatformClientSecret(@Request() req: express.Request, @Body() data: { clientSecret: string }): Promise<IPamCredential | { message: string }> {
        this.setHeader("Cache-Control", "no-store");
        try {
            const isAdmin = await checkIfItIsAdmin(req);
            if (!isAdmin) throw new AuthError(SECURITY_MESSAGES.UNAUTHORIZED);
            const credential = await serviceInstance.savePlatformClientSecret(data?.clientSecret);
            this.setStatus(HTTP_CODES.OK);
            return publicPamCredential(credential);
        } catch (error) {
            this.setStatus(error.code || HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }


    @Security(SECURITY_NAME.bearerAuth)
    @Post("/getTokenData")
    public async tokenIsValid(@Request() req: express.Request, @Body() data: { token?: string }) {
        try {
            // without a token in the body: the token of the request (Authorization header or session cookie)
            const fromBody = typeof data?.token === "string" && data.token.length > 0;
            const token = await TokenService.getInstance().tokenIsValid(fromBody ? data.token : getToken(req));
            const code = token ? HTTP_CODES.OK : HTTP_CODES.UNAUTHORIZED;
            this.setStatus(code);
            return {
                code,
                // a browser never gets the token back
                data: req.headers.origin ? withoutToken(token as any) : token
            }
        } catch (error) {
            if (error instanceof OtherError) { // Auth does not answer
                this.setStatus(error.code);
                return { code: error.code, message: error.message };
            }
            this.setStatus(HTTP_CODES.UNAUTHORIZED)
            return {
                code: HTTP_CODES.UNAUTHORIZED,
                message: "Token is expired or invalid"
            }
        }
    }

}

/** update_data: requested by Auth (signed AuthPlatform "sync") or by an admin of this API */
async function syncDataToAuth(controller: Controller, req: express.Request): Promise<{ message: string }> {
    try {
        if (/^AuthPlatform(?:\s|$)/i.test(<string>req.headers.authorization || "")) {
            if (!(await checkIfItIsAuthPlateform(req, "sync"))) throw new AuthError(SECURITY_MESSAGES.UNAUTHORIZED);
        } else {
            await expressAuthentication(req, SECURITY_NAME.bearerAuth);
            if (!(await checkIfItIsAdmin(req))) throw new AuthError(SECURITY_MESSAGES.UNAUTHORIZED);
        }

        await serviceInstance.sendPamInfoToAuth(true);
        controller.setStatus(HTTP_CODES.OK);
        return { message: "updated" };
    } catch (error) {
        controller.setStatus(error.code || HTTP_CODES.INTERNAL_ERROR);
        return { message: error.message };
    }
}

/** get_bos_cookie_name: asked by Auth (signed AuthPlatform "login-config") before it sets the session cookie */
async function getLoginConfig(controller: Controller, req: express.Request): Promise<{ name: string; clientUrl: string } | { message: string }> {
    try {
        if (!(await checkIfItIsAuthPlateform(req, "login-config"))) throw new AuthError(SECURITY_MESSAGES.UNAUTHORIZED);
        const clientUrl = typeof req.query.clientUrl === "string" ? req.query.clientUrl.trim().replace(/\/$/, "") : "";
        if (!clientUrl || !isAllowedBrowserOrigin(clientUrl)) throw new OtherError(HTTP_CODES.BAD_REQUEST, "Invalid or unauthorized client URL");
        controller.setStatus(HTTP_CODES.OK);
        return { name: getAuthCookieName(), clientUrl };
    } catch (error) {
        controller.setStatus(error instanceof AuthError || error instanceof OtherError ? error.code : HTTP_CODES.BAD_REQUEST);
        return { message: error.message };
    }
}

/**
 * Auth secure-cookie calls the platform at {platform API url}/api/v1/update_data and
 * /api/v1/get_bos_cookie_name: the same routes as under /api/v1/pam.
 */
@Route("/api/v1")
@Tags("Auth")
export class AuthPlatformController extends Controller {
    @Security(SECURITY_NAME.all)
    @Put("/update_data")
    public async syncDataToAdmin(@Request() req: express.Request): Promise<{ message: string }> {
        return syncDataToAuth(this, req);
    }

    @Security(SECURITY_NAME.all)
    @Get("/get_bos_cookie_name")
    public async getAuthCookieName(@Request() req: express.Request): Promise<{ name: string; clientUrl: string } | { message: string }> {
        return getLoginConfig(this, req);
    }
}

export default new AuthController();