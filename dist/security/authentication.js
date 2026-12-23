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
Object.defineProperty(exports, "__esModule", { value: true });
exports.expressAuthentication = expressAuthentication;
exports.checkIfItIsAdmin = checkIfItIsAdmin;
exports.checkIfItIsAuthPlateform = checkIfItIsAuthPlateform;
exports.getProfileId = getProfileId;
exports.getProfileNode = getProfileNode;
exports.checkAndGetTokenInfo = checkAndGetTokenInfo;
const constant_1 = require("../constant");
const services_1 = require("../services");
const utils_1 = require("./utils");
const AuthError_1 = require("./AuthError");
const adminProfile_service_1 = require("../services/adminProfile.service");
async function expressAuthentication(request, securityName, scopes) {
    if (securityName === constant_1.SECURITY_NAME.all)
        return;
    const token = (0, utils_1.getToken)(request);
    if (!token)
        throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.INVALID_TOKEN);
    // called by the routes themselves (tsoa): an application only calls those ticked in its profile
    if (securityName === constant_1.SECURITY_NAME.bearerAuth)
        await checkApplicationAccess(request);
    return token;
}
async function checkApplicationAccess(request) {
    let tokenInfo;
    try {
        tokenInfo = await checkAndGetTokenInfo(request);
    }
    catch (error) {
        if (error instanceof AuthError_1.OtherError)
            throw error; // Auth does not answer
        throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.INVALID_TOKEN);
    }
    if (!services_1.TokenService.getInstance().isAppToken(tokenInfo))
        return;
    const access = await (0, utils_1.appHasAccessToRoute)(tokenInfo.profile?.appProfileBosConfigId, request.method, request.route.path, Object.values(request.params));
    if (!access)
        throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
}
async function checkIfItIsAdmin(request) {
    try {
        let profileId = await getProfileId(request);
        return adminProfile_service_1.AdminProfileService.getInstance().isAdmin(profileId);
    }
    catch (error) {
        return false;
    }
}
/**
 * The request comes from Auth: signed "AuthPlatform <token>" by Auth (secure-cookie), checked by Auth
 * itself (POST /platforms/verifyBosRequest) for the given operation.
 */
async function checkIfItIsAuthPlateform(request, operation) {
    const token = /^AuthPlatform ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(request.headers.authorization || "")?.[1];
    if (!token || token.length > 2048)
        return false;
    return services_1.AuthentificationService.getInstance().verifyAuthPlatformRequest(token, operation);
}
async function getProfileId(request) {
    const tokenInfo = await checkAndGetTokenInfo(request);
    let profileId = tokenInfo.profile.profileId || tokenInfo.profile.userProfileBosConfigId || tokenInfo.profile.appProfileBosConfigId;
    if (!profileId)
        throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.NO_PROFILE_FOUND);
    return profileId;
}
async function getProfileNode(req) {
    const tokenInfo = await checkAndGetTokenInfo(req);
    const isApp = services_1.TokenService.getInstance().isAppToken(tokenInfo);
    const instance = isApp ? services_1.AppProfileService.getInstance() : services_1.UserProfileService.getInstance();
    return instance.getProfileNode(await getProfileId(req));
}
// a route asks for it several times, and each verification is a request to Auth
const verifiedTokens = new WeakMap();
function checkAndGetTokenInfo(request) {
    if (!verifiedTokens.has(request))
        verifiedTokens.set(request, verifyToken(request));
    return verifiedTokens.get(request);
}
async function verifyToken(request) {
    // check token validity
    const token = await expressAuthentication(request);
    const tokenInstance = services_1.TokenService.getInstance();
    const tokenInfo = await tokenInstance.tokenIsValid(token);
    if (!tokenInfo)
        throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.INVALID_TOKEN);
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
//# sourceMappingURL=authentication.js.map