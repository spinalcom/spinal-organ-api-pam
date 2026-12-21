import * as express from "express";
import { SpinalNode } from 'spinal-env-viewer-graph-service';
/**
 * The token of the request: Authorization header (Bearer), then the token in the body, query or
 * x-access-token header, then the httpOnly session cookie of the browser (Auth secure-cookie).
 * "AuthPlatform <token>" (requests signed by Auth) is not a user token.
 */
export declare function getToken(request: express.Request): string;
export declare function profileHasAccessToApi(profile: SpinalNode, apiUrl: string, method: string): Promise<SpinalNode>;
