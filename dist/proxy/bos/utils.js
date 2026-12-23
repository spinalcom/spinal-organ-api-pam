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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.proxyOptions = void 0;
exports.isTryingToDownloadSvf = isTryingToDownloadSvf;
exports.usesBuildingToken = usesBuildingToken;
exports.isUnknownInBuilding = isUnknownInBuilding;
exports._formatBuildingResponse = _formatBuildingResponse;
exports.getBuildingsAuthorizedToProfile = getBuildingsAuthorizedToProfile;
exports.getAppProfileBuildings = getAppProfileBuildings;
exports.getUserProfileBuildings = getUserProfileBuildings;
exports.formatUri = formatUri;
exports.canAccess = canAccess;
exports.profileHasAccessToBuilding = profileHasAccessToBuilding;
exports._get_method = _get_method;
exports.getProfileIdInTokenInfo = getProfileIdInTokenInfo;
const constant_1 = require("../../constant");
const services_1 = require("../../services");
const utils_1 = require("../../utils/pam_v1_utils/utils");
const correspondance_1 = require("./correspondance");
const api_exception_1 = require("../../utils/pam_v1_utils/api_exception");
const authorization_service_1 = __importDefault(require("../../services/authorization.service"));
const buildingUtils_1 = require("../../utils/buildingUtils");
const apiServerEndpoint = "/api/v1/";
const pathOf = (endpoint) => endpoint.split("?")[0];
function isTryingToDownloadSvf(req) {
    if (/BIM\/file/.test(pathOf(req.endpoint))) {
        req["endpoint"] = req.endpoint.replace("/api/v1", "");
        return true;
    }
    return false;
}
/** the routes PAM calls with the token of the building, for its users */
function usesBuildingToken(endpoint) {
    return /\/building\/read\/?$|control_endpoint_list/.test(pathOf(endpoint));
}
/** PAM has just checked the token of the application: a building that finds it invalid has no profile for it */
function isUnknownInBuilding(answer) {
    return answer.includes(constant_1.SECURITY_MESSAGES.INVALID_TOKEN);
}
function _formatBuildingResponse(building) {
    return {
        name: building.name,
        _id: building.id,
        id: building.id,
        address: building.address,
        description: building.description,
        urlBos: building.bosUrl,
        type: building.type,
        localisation: building.location,
    };
}
async function getBuildingsAuthorizedToProfile(tokenInfo) {
    if (services_1.TokenService.getInstance().isAppToken(tokenInfo))
        return getAppProfileBuildings(tokenInfo);
    return getUserProfileBuildings(tokenInfo);
}
async function getAppProfileBuildings(tokenInfo) {
    const instance = services_1.AppProfileService.getInstance();
    const profileId = tokenInfo.profile.appProfileBosConfigId;
    const buildings = await instance.getAllAuthorizedBos(profileId);
    return buildings.map((el) => (0, buildingUtils_1.publicBuildingInfo)(el.info.get()));
}
async function getUserProfileBuildings(tokenInfo) {
    const instance = services_1.UserProfileService.getInstance();
    const profileId = tokenInfo.profile.userProfileBosConfigId || tokenInfo.profile.profileId;
    const buildings = await instance.getAllAuthorizedBos(profileId);
    return buildings.map((el) => (0, buildingUtils_1.publicBuildingInfo)(el.info.get()));
}
function formatUri(argUrl, uri) {
    const base = argUrl.replace(new RegExp(`^${uri}*/`), (el) => ""); // Remove the base URI from the start of the URL
    let url = base.split("/").slice(1).join("/"); // Remove the first segment of the URL, which is the building ID
    let query = "";
    // If the URL contains a query string, separate it from the path
    if (url.includes("?")) {
        query = url.slice(url.indexOf("?"));
        url = url.substring(0, url.indexOf("?"));
    }
    const correspondance = _getCorrespondance(url); // Get the corresponding path from the correspondance object
    // Reconstruct the URL with the base path and query string if it exists
    return (/^api\/v1/.test(correspondance) ? "/" + correspondance : apiServerEndpoint + correspondance) + query;
}
// The building checks the routes itself, also for an application: it gets the token of the caller.
async function canAccess(buildingId, profileId, isAppProfile) {
    return Boolean(await profileHasAccessToBuilding(profileId, buildingId, isAppProfile));
}
const proxyOptions = (useV1) => {
    return {
        memoizeHost: false,
        proxyReqPathResolver: (req) => {
            return req["endpoint"];
        },
        // to use token in header when calling BOS inside the proxy
        proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
            // Add authorization header to autenticate inside BOS_Config
            const endpoint = srcReq["endpoint"];
            if (usesBuildingToken(endpoint) && srcReq._tokenToUse) {
                proxyReqOpts.headers["authorization"] = srcReq._tokenToUse;
            }
            return proxyReqOpts;
        },
        limit: "500gb",
        // time without receiving anything from the building, not the length of the whole answer
        timeout: parseInt(process.env.BUILDING_RESPONSE_TIMEOUT) || 2 * 60 * 1000,
        proxyErrorHandler: (error, res, next) => {
            if (!error?.code || res.headersSent)
                return next(error); // not a connection error
            console.error("A building does not answer:", error.code);
            const message = constant_1.SECURITY_MESSAGES.BUILDING_NO_ANSWER;
            res.status(constant_1.HTTP_CODES.BAD_GATEWAY).send(useV1 ? new api_exception_1.APIException(constant_1.HTTP_CODES.BAD_GATEWAY, message).getAll() : { message });
        },
        // This decorates the response sent to the user (it's used to match PAM V1 response format)
        userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
            let statusCode = proxyRes.statusCode;
            if (userReq._isApp && statusCode === constant_1.HTTP_CODES.UNAUTHORIZED && isUnknownInBuilding(proxyResData.toString())) {
                statusCode = constant_1.HTTP_CODES.FORBIDDEN;
                userRes.status(statusCode);
                proxyResData = Buffer.from(JSON.stringify({ message: constant_1.SECURITY_MESSAGES.UNKNOWN_IN_BUILDING }));
            }
            return new Promise((resolve, reject) => {
                if (!useV1)
                    return resolve(proxyResData); // If not using V1, return the data as is
                // If using V1, format the response
                try {
                    if (statusCode >= 400 && statusCode <= 599) {
                        throw new api_exception_1.APIException(statusCode, proxyResData.toString());
                    }
                    const response = JSON.parse(proxyResData.toString());
                    const data = utils_1.Utils.getReturnObj(null, response, _get_method(proxyRes.req.method, proxyRes.statusCode));
                    resolve(data);
                }
                catch (error) {
                    const oErr = utils_1.Utils.getErrObj(error, "");
                    oErr.msg.datas = { ko: {} };
                    resolve(oErr.msg);
                }
            });
        },
    };
};
exports.proxyOptions = proxyOptions;
async function profileHasAccessToBuilding(profileId, buildingId, isAppProfile) {
    const instance = isAppProfile ? services_1.AppProfileService.getInstance() : services_1.UserProfileService.getInstance();
    const profile = await instance.getProfileNode(profileId);
    // return _hasAccessToBuilding(profile, buildingId);
    return authorization_service_1.default.getInstance().profileHasAccessToNode(profile, buildingId);
}
///////////////////////////////////
//            PRIVATES           //
///////////////////////////////////
function _getCorrespondance(url) {
    const found = Object.keys(correspondance_1.correspondanceObj).find((el) => {
        const t = el.replace(/\{(.*?)\}/g, (el) => "(.*?)");
        const regex = new RegExp(`^${t}$`);
        return url.match(regex);
    });
    if (found) {
        const urls = url.split("/");
        const list = correspondance_1.correspondanceObj[found].split("/");
        let final = "";
        for (let index = 0; index < list.length; index++) {
            const element = list[index];
            let item = "";
            if (element.includes("{") && element.includes("}"))
                item = urls[index];
            else
                item = list[index];
            final += index === 0 ? item : "/" + item;
        }
        return final;
    }
    return url;
}
function _hasAccessToBuilding(profile, buildingId) {
    for (const { buildings } of profile.authorized) {
        const found = buildings.find(({ building }) => building.getId().get() === buildingId);
        if (found)
            return found;
    }
    return;
}
function _get_method(method, statusCode) {
    switch (method) {
        case "POST":
            if (statusCode === constant_1.HTTP_CODES.CREATED)
                return "ADD";
            return "READ";
        case "DELETE":
            return "DEL";
        default:
            if (statusCode >= 400 && statusCode <= 599)
                return "ERROR";
            return "READ";
    }
}
function getProfileIdInTokenInfo(tokenInfo) {
    if (services_1.TokenService.getInstance().isAppToken(tokenInfo))
        return tokenInfo.profile.appProfileBosConfigId;
    if (services_1.TokenService.getInstance().isUserToken(tokenInfo))
        return tokenInfo.profile.userProfileBosConfigId;
    return tokenInfo.profile.profileId;
}
//# sourceMappingURL=utils.js.map