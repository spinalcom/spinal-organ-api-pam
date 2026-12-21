import * as express from "express";
/**
 * Login with Auth secure-cookie: Auth puts the session token in an httpOnly cookie and sends the
 * browser back to the portal (clientUrl), after asking this API the cookie name and whether the
 * portal is allowed (GET /api/v1/get_bos_cookie_name).
 */
export declare function useLoginProxy(app: express.Application): Promise<void>;
