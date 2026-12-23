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

import * as express from "express";
import { APP_PROFILE_TYPE, SECURITY_MESSAGES, SECURITY_NAME, USER_TYPES } from "../constant";
import { AppProfileService, AuthentificationService, TokenService, UserProfileService } from "../services";
import { appHasAccessToRoute, getToken } from "./utils";
import { AuthError, OtherError } from "./AuthError";
import { AdminProfileService } from "../services/adminProfile.service";
import { SpinalNode } from "spinal-env-viewer-graph-service";
import { IApplicationToken, IUserToken } from "../interfaces";


export async function expressAuthentication(request: express.Request, securityName?: string, scopes?: string[]) {
    if (securityName === SECURITY_NAME.all) return;

    const token = getToken(request);
    if (!token) throw new AuthError(SECURITY_MESSAGES.INVALID_TOKEN);

    // called by the routes themselves (tsoa): an application only calls those ticked in its profile
    if (securityName === SECURITY_NAME.bearerAuth) await checkApplicationAccess(request);

    return token;
}

async function checkApplicationAccess(request: express.Request): Promise<void> {
    let tokenInfo: any;
    try {
        tokenInfo = await checkAndGetTokenInfo(request);
    } catch (error) {
        if (error instanceof OtherError) throw error; // Auth does not answer
        throw new AuthError(SECURITY_MESSAGES.INVALID_TOKEN);
    }

    if (!TokenService.getInstance().isAppToken(tokenInfo)) return;

    const access = await appHasAccessToRoute(tokenInfo.profile?.appProfileBosConfigId, request.method, request.route.path, Object.values(request.params) as string[]);
    if (!access) throw new AuthError(SECURITY_MESSAGES.UNAUTHORIZED);
}


export async function checkIfItIsAdmin(request: express.Request): Promise<boolean> {
    try {
        let profileId = await getProfileId(request);
        return AdminProfileService.getInstance().isAdmin(profileId)
    } catch (error) {
        return false;
    }

}

/**
 * The request comes from Auth: signed "AuthPlatform <token>" by Auth (secure-cookie), checked by Auth
 * itself (POST /platforms/verifyBosRequest) for the given operation.
 */
export async function checkIfItIsAuthPlateform(request: express.Request, operation: "sync" | "login-config"): Promise<boolean> {
    const token = /^AuthPlatform ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(<string>request.headers.authorization || "")?.[1];
    if (!token || token.length > 2048) return false;
    return AuthentificationService.getInstance().verifyAuthPlatformRequest(token, operation);
}


export async function getProfileId(request: express.Request): Promise<string> {
    const tokenInfo: any = await checkAndGetTokenInfo(request);

    let profileId = tokenInfo.profile.profileId || tokenInfo.profile.userProfileBosConfigId || tokenInfo.profile.appProfileBosConfigId;
    if (!profileId) throw new AuthError(SECURITY_MESSAGES.NO_PROFILE_FOUND);

    return profileId;
}



export async function getProfileNode(req: express.Request): Promise<SpinalNode> {
    const tokenInfo = await checkAndGetTokenInfo(req);
    const isApp = TokenService.getInstance().isAppToken(tokenInfo);

    const instance = isApp ? AppProfileService.getInstance() : UserProfileService.getInstance();

    return instance.getProfileNode(await getProfileId(req));
}


// a route asks for it several times, and each verification is a request to Auth
const verifiedTokens = new WeakMap<express.Request, Promise<any>>();

export function checkAndGetTokenInfo(request: express.Request): Promise<any> {
    if (!verifiedTokens.has(request)) verifiedTokens.set(request, verifyToken(request));
    return verifiedTokens.get(request);
}

async function verifyToken(request: express.Request) {
    // check token validity
    const token = await expressAuthentication(request);

    const tokenInstance = TokenService.getInstance();

    const tokenInfo: any = await tokenInstance.tokenIsValid(token);
    if (!tokenInfo) throw new AuthError(SECURITY_MESSAGES.INVALID_TOKEN);

    return tokenInfo;
}




// export async function expressAuthentication(
//   request: express.Request,
//   securityName: string,
//   scopes?: string[]
// ): Promise<any> {
//   if (securityName === SECURITY_NAME.all) return;

//   const tokenInfo: any = await checkAndGetTokenInfo(request);

//   // get profile Node
//   let profileId =
//     tokenInfo.profile.profileId ||
//     tokenInfo.profile.userProfileBosConfigId ||
//     tokenInfo.profile.appProfileBosConfigId;
//   if (!profileId) throw new AuthError(SECURITY_MESSAGES.NO_PROFILE_FOUND);

//   let profileNode =
//     (await AppProfileService.getInstance()._getAppProfileNode(profileId)) ||
//     (await UserProfileService.getInstance()._getUserProfileNode(profileId));
//   if (!profileNode) throw new AuthError(SECURITY_MESSAGES.NO_PROFILE_FOUND);

//   // Check if profile has access to api route
//   // if (profileNode.info.type.get() === APP_PROFILE_TYPE) {
//   //     const apiUrl = request.url;
//   //     const method = request.method;
//   //     const isAuthorized = await profileHasAccessToApi(profileNode, apiUrl, method);
//   //     if (!isAuthorized) throw new AuthError(SECURITY_MESSAGES.UNAUTHORIZED);
//   // }

//   (<any>request).profileId = profileId;

//   return tokenInfo;
// }