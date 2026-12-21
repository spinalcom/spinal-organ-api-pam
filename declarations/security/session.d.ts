import * as express from "express";
/**
 * Name of the session cookie: Auth asks for it (GET /api/v1/get_bos_cookie_name); the portal must
 * use the same. Read when used, not when this module loads: .env is loaded after the imports.
 */
export declare function getAuthCookieName(): string;
/** session cookie of the Swagger documentation (see docsAuth) */
export declare const DOCS_AUTH_COOKIE_NAME = "pam_docs_token";
/** routes Auth posts to from another site: no Origin check, no CORS */
export declare const AUTH_CALLBACK_PATHS: string[];
/** every value sent under this name, oldest first (the browser orders same-path cookies by creation) */
export declare function readCookies(req: {
    headers: {
        cookie?: string;
    };
}, name: string): string[];
/**
 * The newest value of the cookie. The same name can be sent twice, after AUTH_COOKIE_DOMAIN
 * changed: the cookie of the former setting (oldest, sent first) must not hide the current one.
 */
export declare function readCookie(req: {
    headers: {
        cookie?: string;
    };
}, name: string): string | undefined;
export declare function getSessionToken(req: {
    headers: {
        cookie?: string;
    };
}): string | undefined;
export declare function getBrowserAuthToken(req: {
    headers: {
        cookie?: string;
    };
}): string | undefined;
export declare function setSessionCookie(req: express.Request, res: express.Response, token: string, expiresAt?: number): void;
export declare function clearSessionCookie(req: express.Request, res: express.Response): void;
/** a session cookie sent twice (former and current AUTH_COOKIE_DOMAIN): the former one is removed */
export declare function removeDuplicateSessionCookie(req: express.Request, res: express.Response, next: express.NextFunction): void;
/** origins of the portals allowed to use the session (CORS_ALLOWED_ORIGINS, comma-separated) */
export declare function allowedBrowserOrigins(): string[];
export declare function isAllowedBrowserOrigin(origin: string | undefined): boolean;
/**
 * CSRF protection of the cookie session: a request that writes with the session cookie must come
 * from an allowed portal (or this API's own origin, e.g. Swagger). Requests with an Authorization
 * header do not use the cookie and are not concerned.
 */
export declare function sessionCsrfProtection(req: express.Request, res: express.Response, next: express.NextFunction): void;
