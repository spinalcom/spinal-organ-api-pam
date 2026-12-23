"use strict";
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
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthPlatformController = exports.AuthController = void 0;
const services_1 = require("../services");
const express = __importStar(require("express"));
const constant_1 = require("../constant");
const tsoa_1 = require("tsoa");
const authentication_1 = require("../security/authentication");
const AuthError_1 = require("../security/AuthError");
const utils_1 = require("../security/utils");
const session_1 = require("../security/session");
const globalCache = __importStar(require("global-cache"));
/** the session data sent to the browser: never the token itself, which stays in the httpOnly cookie */
function withoutToken(data) {
    if (!data || typeof data !== "object")
        return data;
    const { token, ...rest } = data;
    return rest;
}
const serviceInstance = services_1.AuthentificationService.getInstance();
/** The credential of the registered auth platform as the admin UI may see it: never the platform token. */
function publicPamCredential(credential) {
    if (!credential || typeof credential !== "object")
        return credential;
    const { tokenPamToAdmin, TokenBosAdmin, token, ...visible } = credential;
    return visible;
}
let AuthController = class AuthController extends tsoa_1.Controller {
    constructor() {
        super();
    }
    /**
     * Opens a browser session with a user name and password (admin login of the portal): the token
     * goes into the httpOnly session cookie only.
     */
    async createSession(req, credential) {
        this.setHeader("Cache-Control", "no-store");
        try {
            const { code, data } = await serviceInstance.authenticate(credential);
            if (code === constant_1.HTTP_CODES.TOO_MANY_REQUESTS) {
                this.setStatus(code);
                return { code, message: data };
            }
            if (code !== constant_1.HTTP_CODES.OK || typeof data === "string" || !data?.token) {
                this.setStatus(constant_1.HTTP_CODES.UNAUTHORIZED);
                return { code: constant_1.HTTP_CODES.UNAUTHORIZED, message: "Invalid credentials" };
            }
            (0, session_1.setSessionCookie)(req, req.res, data.token, data.expieredToken);
            this.setStatus(constant_1.HTTP_CODES.OK);
            return { code: constant_1.HTTP_CODES.OK, data: withoutToken(data) };
        }
        catch (_error) {
            this.setStatus(constant_1.HTTP_CODES.UNAUTHORIZED);
            return { code: constant_1.HTTP_CODES.UNAUTHORIZED, message: "Invalid credentials" };
        }
    }
    /** The session of the browser (session cookie): its user data, without the token. */
    async getSession(req) {
        this.setHeader("Cache-Control", "no-store");
        try {
            const token = (0, utils_1.getToken)(req);
            const tokenInfo = token && await services_1.TokenService.getInstance().tokenIsValid(token);
            if (!tokenInfo)
                throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.INVALID_TOKEN);
            (0, session_1.setSessionCookie)(req, req.res, token, tokenInfo.expieredToken);
            this.setStatus(constant_1.HTTP_CODES.OK);
            return { code: constant_1.HTTP_CODES.OK, data: withoutToken(tokenInfo) };
        }
        catch (error) {
            if (error instanceof AuthError_1.OtherError) { // Auth does not answer: the session may still be good
                this.setStatus(error.code);
                return { code: error.code, message: error.message };
            }
            (0, session_1.clearSessionCookie)(req, req.res);
            this.setStatus(constant_1.HTTP_CODES.UNAUTHORIZED);
            return { code: constant_1.HTTP_CODES.UNAUTHORIZED, message: constant_1.SECURITY_MESSAGES.INVALID_TOKEN };
        }
    }
    async closeSession(req) {
        const token = (0, utils_1.getToken)(req);
        const deleted = token ? await services_1.TokenService.getInstance().deleteToken(token) : false;
        if (token)
            globalCache.delete(token);
        (0, session_1.clearSessionCookie)(req, req.res);
        this.setStatus(constant_1.HTTP_CODES.OK);
        return { message: deleted ? "Session closed" : "No session" };
    }
    async authenticate(req, credential) {
        try {
            // the token is returned in the response: for servers and applications, never for a browser
            if (req.headers.origin) {
                this.setStatus(constant_1.HTTP_CODES.FORBIDDEN);
                return { message: "Browser clients must use /api/v1/pam/session/login" };
            }
            const { code, data } = await serviceInstance.authenticate(credential);
            this.setStatus(code);
            return data;
        }
        catch (error) {
            this.setStatus(error.code || constant_1.HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }
    async consumeCodeUnique(req, data) {
        try {
            if (req.headers.origin) {
                this.setStatus(constant_1.HTTP_CODES.FORBIDDEN);
                return { message: "Token responses are not available to browser clients" };
            }
            const resp = await serviceInstance.consumeCodeUnique(data.code);
            this.setStatus(constant_1.HTTP_CODES.OK);
            return resp;
        }
        catch (error) {
            this.setStatus(error.code || constant_1.HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }
    async registerPamInAuthPlatform(req, data) {
        try {
            const isAdmin = await (0, authentication_1.checkIfItIsAdmin)(req);
            if (!isAdmin)
                throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
            const registeredData = await serviceInstance.registerPamInAuthPlatform(data.urlAdmin, data.clientId, data.clientSecret);
            await serviceInstance.sendPamInfoToAuth();
            this.setStatus(constant_1.HTTP_CODES.OK);
            return publicPamCredential(registeredData);
        }
        catch (error) {
            this.setStatus(error.code || constant_1.HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }
    async updatePamTokenInAuthPlatform(req) {
        try {
            const isAdmin = await (0, authentication_1.checkIfItIsAdmin)(req);
            if (!isAdmin)
                throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
            await serviceInstance.updatePamTokenInAuthPlatform(); // the new token stays in the API
            this.setStatus(constant_1.HTTP_CODES.OK);
            return { code: constant_1.HTTP_CODES.OK, message: "platform token renewed" };
        }
        catch (error) {
            this.setStatus(error.code || constant_1.HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }
    async getBosToAdminCredential(req) {
        try {
            const isAdmin = await (0, authentication_1.checkIfItIsAdmin)(req);
            if (!isAdmin)
                throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
            const bosCredential = await serviceInstance.getPamCredentials();
            if (bosCredential) {
                this.setStatus(constant_1.HTTP_CODES.OK);
                return publicPamCredential(bosCredential);
            }
            this.setStatus(constant_1.HTTP_CODES.NOT_FOUND);
            return { message: "No admin registered" };
        }
        catch (error) {
            this.setStatus(error.code || constant_1.HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }
    async deleteAdmin(req) {
        try {
            const isAdmin = await (0, authentication_1.checkIfItIsAdmin)(req);
            if (!isAdmin)
                throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
            const deleted = await serviceInstance.disconnectPamFromAuthPlateform();
            const status = deleted ? constant_1.HTTP_CODES.OK : constant_1.HTTP_CODES.BAD_REQUEST;
            const message = deleted ? "deleted with success" : "something went wrong, please check your input data";
            this.setStatus(status);
            return { message };
        }
        catch (error) {
            this.setStatus(error.code || constant_1.HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }
    async getAdminCredential(req) {
        try {
            const isAdmin = await (0, authentication_1.checkIfItIsAdmin)(req);
            if (!isAdmin)
                throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
            const adminCredential = await serviceInstance.getAuthCredentials();
            if (adminCredential) {
                this.setStatus(constant_1.HTTP_CODES.OK);
                return adminCredential;
            }
            this.setStatus(constant_1.HTTP_CODES.NOT_FOUND);
            return { message: "No admin registered" };
        }
        catch (error) {
            this.setStatus(error.code || constant_1.HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }
    async syncDataToAdmin(req) {
        return syncDataToAuth(this, req);
    }
    /** Called by Auth (signed AuthPlatform): the session cookie name, and whether the portal clientUrl is allowed. */
    async getAuthCookieName(req) {
        return getLoginConfig(this, req);
    }
    /**
     * Saves the platform client secret (given by Auth with the clientId): this API renews its
     * platform token with it. For a PAM registered before this version, or after a rotation in Auth.
     */
    async savePlatformClientSecret(req, data) {
        this.setHeader("Cache-Control", "no-store");
        try {
            const isAdmin = await (0, authentication_1.checkIfItIsAdmin)(req);
            if (!isAdmin)
                throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
            const credential = await serviceInstance.savePlatformClientSecret(data?.clientSecret);
            this.setStatus(constant_1.HTTP_CODES.OK);
            return publicPamCredential(credential);
        }
        catch (error) {
            this.setStatus(error.code || constant_1.HTTP_CODES.INTERNAL_ERROR);
            return { message: error.message };
        }
    }
    async tokenIsValid(req, data) {
        try {
            // without a token in the body: the token of the request (Authorization header or session cookie)
            const fromBody = typeof data?.token === "string" && data.token.length > 0;
            const token = await services_1.TokenService.getInstance().tokenIsValid(fromBody ? data.token : (0, utils_1.getToken)(req));
            const code = token ? constant_1.HTTP_CODES.OK : constant_1.HTTP_CODES.UNAUTHORIZED;
            this.setStatus(code);
            return {
                code,
                // a browser never gets the token back
                data: req.headers.origin ? withoutToken(token) : token
            };
        }
        catch (error) {
            if (error instanceof AuthError_1.OtherError) { // Auth does not answer
                this.setStatus(error.code);
                return { code: error.code, message: error.message };
            }
            this.setStatus(constant_1.HTTP_CODES.UNAUTHORIZED);
            return {
                code: constant_1.HTTP_CODES.UNAUTHORIZED,
                message: "Token is expired or invalid"
            };
        }
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.all),
    (0, tsoa_1.Post)("/session/login"),
    __param(0, (0, tsoa_1.Request)()),
    __param(1, (0, tsoa_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "createSession", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.all),
    (0, tsoa_1.Get)("/session"),
    __param(0, (0, tsoa_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "getSession", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.all),
    (0, tsoa_1.Post)("/session/logout"),
    __param(0, (0, tsoa_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "closeSession", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.all),
    (0, tsoa_1.Post)("/auth"),
    __param(0, (0, tsoa_1.Request)()),
    __param(1, (0, tsoa_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "authenticate", null);
__decorate([
    (0, tsoa_1.Post)("/consume/code"),
    __param(0, (0, tsoa_1.Request)()),
    __param(1, (0, tsoa_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "consumeCodeUnique", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.bearerAuth),
    (0, tsoa_1.Post)("/register_admin"),
    __param(0, (0, tsoa_1.Request)()),
    __param(1, (0, tsoa_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "registerPamInAuthPlatform", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.bearerAuth),
    (0, tsoa_1.Post)("/update_platform_token"),
    __param(0, (0, tsoa_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "updatePamTokenInAuthPlatform", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.bearerAuth),
    (0, tsoa_1.Get)("/get_pam_to_auth_credential"),
    __param(0, (0, tsoa_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "getBosToAdminCredential", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.bearerAuth),
    (0, tsoa_1.Delete)("/delete_admin"),
    __param(0, (0, tsoa_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "deleteAdmin", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.bearerAuth),
    (0, tsoa_1.Get)("/get_admin_to_pam_credential"),
    __param(0, (0, tsoa_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "getAdminCredential", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.all),
    (0, tsoa_1.Put)("/update_data"),
    __param(0, (0, tsoa_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "syncDataToAdmin", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.all),
    (0, tsoa_1.Get)("/get_bos_cookie_name"),
    __param(0, (0, tsoa_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "getAuthCookieName", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.bearerAuth),
    (0, tsoa_1.Put)("/auth_platform_client_secret"),
    __param(0, (0, tsoa_1.Request)()),
    __param(1, (0, tsoa_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "savePlatformClientSecret", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.bearerAuth),
    (0, tsoa_1.Post)("/getTokenData"),
    __param(0, (0, tsoa_1.Request)()),
    __param(1, (0, tsoa_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "tokenIsValid", null);
exports.AuthController = AuthController = __decorate([
    (0, tsoa_1.Route)("/api/v1/pam"),
    (0, tsoa_1.Tags)("Auth"),
    __metadata("design:paramtypes", [])
], AuthController);
/** update_data: requested by Auth (signed AuthPlatform "sync") or by an admin of this API */
async function syncDataToAuth(controller, req) {
    try {
        if (/^AuthPlatform(?:\s|$)/i.test(req.headers.authorization || "")) {
            if (!(await (0, authentication_1.checkIfItIsAuthPlateform)(req, "sync")))
                throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
        }
        else {
            await (0, authentication_1.expressAuthentication)(req, constant_1.SECURITY_NAME.bearerAuth);
            if (!(await (0, authentication_1.checkIfItIsAdmin)(req)))
                throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
        }
        await serviceInstance.sendPamInfoToAuth(true);
        controller.setStatus(constant_1.HTTP_CODES.OK);
        return { message: "updated" };
    }
    catch (error) {
        controller.setStatus(error.code || constant_1.HTTP_CODES.INTERNAL_ERROR);
        return { message: error.message };
    }
}
/** get_bos_cookie_name: asked by Auth (signed AuthPlatform "login-config") before it sets the session cookie */
async function getLoginConfig(controller, req) {
    try {
        if (!(await (0, authentication_1.checkIfItIsAuthPlateform)(req, "login-config")))
            throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
        const clientUrl = typeof req.query.clientUrl === "string" ? req.query.clientUrl.trim().replace(/\/$/, "") : "";
        if (!clientUrl || !(0, session_1.isAllowedBrowserOrigin)(clientUrl))
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_REQUEST, "Invalid or unauthorized client URL");
        controller.setStatus(constant_1.HTTP_CODES.OK);
        return { name: (0, session_1.getAuthCookieName)(), clientUrl };
    }
    catch (error) {
        controller.setStatus(error instanceof AuthError_1.AuthError || error instanceof AuthError_1.OtherError ? error.code : constant_1.HTTP_CODES.BAD_REQUEST);
        return { message: error.message };
    }
}
/**
 * Auth secure-cookie calls the platform at {platform API url}/api/v1/update_data and
 * /api/v1/get_bos_cookie_name: the same routes as under /api/v1/pam.
 */
let AuthPlatformController = class AuthPlatformController extends tsoa_1.Controller {
    async syncDataToAdmin(req) {
        return syncDataToAuth(this, req);
    }
    async getAuthCookieName(req) {
        return getLoginConfig(this, req);
    }
};
exports.AuthPlatformController = AuthPlatformController;
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.all),
    (0, tsoa_1.Put)("/update_data"),
    __param(0, (0, tsoa_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthPlatformController.prototype, "syncDataToAdmin", null);
__decorate([
    (0, tsoa_1.Security)(constant_1.SECURITY_NAME.all),
    (0, tsoa_1.Get)("/get_bos_cookie_name"),
    __param(0, (0, tsoa_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthPlatformController.prototype, "getAuthCookieName", null);
exports.AuthPlatformController = AuthPlatformController = __decorate([
    (0, tsoa_1.Route)("/api/v1"),
    (0, tsoa_1.Tags)("Auth")
], AuthPlatformController);
exports.default = new AuthController();
//# sourceMappingURL=auth.controller.js.map