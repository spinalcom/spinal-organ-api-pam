import * as express from "express";
/**
 * The token of the request: Authorization header (Bearer), then the token in the body, query or
 * x-access-token header, then the httpOnly session cookie of the browser (Auth secure-cookie).
 * "AuthPlatform <token>" (requests signed by Auth) is not a user token.
 */
export declare function getToken(request: express.Request): string;
/**
 * Whether an application may call a PAM route: it must be ticked in its profile, in the portfolio the
 * request is about (named in the path, or holding the building named there), else in any of them.
 * @param route path of the route as declared, with its parameters ("/api/v1/pam/get_building/:id")
 * @param params values of these parameters
 */
export declare function appHasAccessToRoute(profileId: string, method: string, route: string, params: string[]): Promise<boolean>;
