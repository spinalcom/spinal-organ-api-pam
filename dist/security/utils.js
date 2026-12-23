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
exports.getToken = getToken;
exports.appHasAccessToRoute = appHasAccessToRoute;
const session_1 = require("./session");
const appProfile_service_1 = require("../services/appProfile.service");
const apiRoute_1 = require("../utils/apiRoute");
/**
 * The token of the request: Authorization header (Bearer), then the token in the body, query or
 * x-access-token header, then the httpOnly session cookie of the browser (Auth secure-cookie).
 * "AuthPlatform <token>" (requests signed by Auth) is not a user token.
 */
function getToken(request) {
    const header = (request.headers.authorization || request.headers.Authorization);
    if (header && !/^AuthPlatform\s/i.test(header)) {
        const [, token] = header.split(" ");
        if (token)
            return token;
    }
    const token = request.body?.token || request.query?.token || request.headers["x-access-token"];
    if (token)
        return token;
    return (0, session_1.getBrowserAuthToken)(request);
}
/**
 * Whether an application may call a PAM route: it must be ticked in its profile, in the portfolio the
 * request is about (named in the path, or holding the building named there), else in any of them.
 * @param route path of the route as declared, with its parameters ("/api/v1/pam/get_building/:id")
 * @param params values of these parameters
 */
async function appHasAccessToRoute(profileId, method, route, params) {
    const profile = profileId && await appProfile_service_1.AppProfileService.getInstance().getProfileNode(profileId);
    if (!profile)
        return false;
    const key = (0, apiRoute_1.routeKey)(method, route);
    const isNamed = (node) => params.includes(node.getId().get());
    const portofolios = await appProfile_service_1.AppProfileService.getInstance().getPortofolioAuthStructure(profile);
    let concerned = portofolios.filter(({ portofolio }) => isNamed(portofolio));
    if (concerned.length === 0)
        concerned = portofolios.filter(({ buildings }) => buildings.some(({ building }) => isNamed(building)));
    if (concerned.length === 0)
        concerned = portofolios;
    return concerned.some(({ apis }) => apis.some(({ info }) => (0, apiRoute_1.routeKey)(info.method?.get(), info.route?.get()) === key));
}
// async function getProfileNode(profileId: string): Promise<SpinalNode> {
//     let profile = await UserProfileService.getInstance().getUserProfile(profileId);
//     if (profile) return profile.node;
//     profile = await AppProfileService.getInstance().getAppProfile(profileId);
//     if (profile) return profile.node;
// }
// export async function checkIfProfileHasAccess(req: Request, profileId: string): Promise<boolean> {
//     // const params = (<any>req).params;
//     // const profile = await getProfileNode(profileId);
//     // if (!profile) return false;
//     // for (const key in params) {
//     //     if (Object.prototype.hasOwnProperty.call(params, key)) {
//     //         const element = params[key];
//     //         if (element === profileId) continue;
//     //         const access = await authorizationInstance.profileHasAccess(profile, element);
//     //         if (!access) return false
//     //     }
//     // }
//     return true;
// }
//# sourceMappingURL=utils.js.map