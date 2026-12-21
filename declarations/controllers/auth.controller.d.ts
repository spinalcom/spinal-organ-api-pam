import * as express from "express";
import { HTTP_CODES } from "../constant";
import { Controller } from "tsoa";
import { IAdmin, IAdminCredential, IAppCredential, IApplicationToken, IOAuth2Credential, IPamCredential, IUserCredential, IUserToken } from "../interfaces";
export declare class AuthController extends Controller {
    constructor();
    /**
     * Opens a browser session with a user name and password (admin login of the portal): the token
     * goes into the httpOnly session cookie only.
     */
    createSession(req: express.Request, credential: IUserCredential): Promise<any>;
    /** The session of the browser (session cookie): its user data, without the token. */
    getSession(req: express.Request): Promise<any>;
    closeSession(req: express.Request): Promise<{
        message: string;
    }>;
    authenticate(req: express.Request, credential: IUserCredential | IAppCredential | IOAuth2Credential): Promise<string | IApplicationToken | IUserToken | {
        message: string;
    }>;
    consumeCodeUnique(req: express.Request, data: {
        code: string;
    }): Promise<string | IApplicationToken | IUserToken | {
        message: string;
    }>;
    registerPamInAuthPlatform(req: express.Request, data: IAdmin): Promise<IPamCredential | {
        message: string;
    }>;
    updatePamTokenInAuthPlatform(req: express.Request): Promise<{
        token: string;
        code: number;
    } | {
        message: string;
    }>;
    getBosToAdminCredential(req: express.Request): Promise<IPamCredential | {
        message: string;
    }>;
    deleteAdmin(req: express.Request): Promise<{
        message: string;
    }>;
    getAdminCredential(req: express.Request): Promise<IAdminCredential | {
        message: string;
    }>;
    syncDataToAdmin(req: express.Request): Promise<{
        message: string;
    }>;
    /** Called by Auth (signed AuthPlatform): the session cookie name, and whether the portal clientUrl is allowed. */
    getAuthCookieName(req: express.Request): Promise<{
        name: string;
        clientUrl: string;
    } | {
        message: string;
    }>;
    /**
     * Saves the platform client secret (given by Auth with the clientId): this API renews its
     * platform token with it. For a PAM registered before this version, or after a rotation in Auth.
     */
    savePlatformClientSecret(req: express.Request, data: {
        clientSecret: string;
    }): Promise<IPamCredential | {
        message: string;
    }>;
    tokenIsValid(req: express.Request, data: {
        token?: string;
    }): Promise<{
        code: HTTP_CODES;
        data: any;
        message?: undefined;
    } | {
        code: HTTP_CODES;
        message: string;
        data?: undefined;
    }>;
}
/**
 * Auth secure-cookie calls the platform at {platform API url}/api/v1/update_data and
 * /api/v1/get_bos_cookie_name: the same routes as under /api/v1/pam.
 */
export declare class AuthPlatformController extends Controller {
    syncDataToAdmin(req: express.Request): Promise<{
        message: string;
    }>;
    getAuthCookieName(req: express.Request): Promise<{
        name: string;
        clientUrl: string;
    } | {
        message: string;
    }>;
}
declare const _default: AuthController;
export default _default;
