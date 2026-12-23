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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = configureProxy;
const constant_1 = require("../../constant");
const services_1 = require("../../services");
const express_http_proxy_1 = __importDefault(require("express-http-proxy"));
const authentication_1 = require("../../security/authentication");
const utils_1 = require("./utils");
const utils_2 = require("../../utils/pam_v1_utils/utils");
const AuthError_1 = require("../../security/AuthError");
const buildingUtils_1 = require("../../utils/buildingUtils");
const api_exception_1 = require("../../utils/pam_v1_utils/api_exception");
const bodyParser = __importStar(require("body-parser"));
const expressMiddlewares_1 = require("../../utils/expressMiddlewares");
const atob_1 = __importDefault(require("atob"));
function configureProxy(app, useV1 = false) {
    if (useV1)
        _useV1Routes(app);
    const uri = !useV1 ? constant_1.BOS_BASE_URI_V2 : `(${constant_1.BOS_BASE_URI_V1}|${constant_1.BOS_BASE_URI_V1_2})`;
    const routes = (!useV1 ? [constant_1.BOS_BASE_URI_V2] : [constant_1.BOS_BASE_URI_V1, constant_1.BOS_BASE_URI_V1_2]).map((base) => `${base}/:building_id{/*splat}`);
    app.all(routes, async (req, res, next) => {
        try {
            const building_id = req.params.building_id;
            req["endpoint"] = (0, utils_1.formatUri)(req.url, uri);
            //////////////////////////////////////////////
            //   Check if user has access to building
            //////////////////////////////////////////////
            const building = await services_1.BuildingService.getInstance().getBuildingById(building_id);
            if (!building)
                throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
            const url = building.info.apiUrl.get();
            const token = building.info.tokenToUse?.get() || "";
            req._bosTargetUrl = url;
            //////////////////////////////////////////////
            //   Condition to skip .svf file downloading
            //////////////////////////////////////////////
            if ((0, utils_1.isTryingToDownloadSvf)(req))
                return next();
            const tokenInfo = await (0, authentication_1.checkAndGetTokenInfo)(req);
            const isAppProfile = services_1.TokenService.getInstance().isAppToken(tokenInfo);
            const profileId = tokenInfo.profile.appProfileBosConfigId || tokenInfo.profile.userProfileBosConfigId || tokenInfo.profile.profileId;
            // if (tokenInfo.userInfo?.type != USER_TYPES.ADMIN) {
            const access = await (0, utils_1.canAccess)(building_id, profileId, isAppProfile);
            if (!access)
                throw new AuthError_1.AuthError(constant_1.SECURITY_MESSAGES.UNAUTHORIZED);
            req._isApp = isAppProfile;
            // an application keeps its own token: the building checks what it may call
            if (!isAppProfile && token.trim().length > 0)
                req._tokenToUse = `Bearer ${token}`;
            // }
            //////////////////////////////////////////////
            //   Condition to check
            //////////////////////////////////////////////
            const reqWithOutApi = req.endpoint.replace("/api/v1", "");
            if (reqWithOutApi === "/" || reqWithOutApi.length == 0) {
                let data = (0, buildingUtils_1.publicBuildingInfo)(building.info.get());
                if (useV1)
                    data = utils_2.Utils.getReturnObj(null, (0, utils_1._formatBuildingResponse)(data), req.method, "READ");
                return res.status(constant_1.HTTP_CODES.OK).send(data);
            }
            next();
        }
        catch (error) {
            if (useV1) {
                const apiExc = new api_exception_1.APIException(error.code || constant_1.HTTP_CODES.UNAUTHORIZED, error.message);
                const err = utils_2.Utils.getErrObj(apiExc, "");
                return res.status(Number.isInteger(err.code) ? err.code : constant_1.HTTP_CODES.INTERNAL_ERROR).send(err.msg);
            }
            return res.status(refusalCode(error)).send(error.message);
        }
    }, (0, express_http_proxy_1.default)((req) => req._bosTargetUrl, (0, utils_1.proxyOptions)(useV1)));
}
/** a refusal is a 401, unless the token could not be checked (Auth does not answer) */
function refusalCode(error) {
    return error instanceof AuthError_1.OtherError ? error.code : constant_1.HTTP_CODES.UNAUTHORIZED;
}
function _useV1Routes(app) {
    app.get("/v1/building_list", async (req, res) => {
        try {
            const tokenInfo = await (0, authentication_1.checkAndGetTokenInfo)(req);
            // let isApp;
            // let profileId;
            // if (tokenInfo.profile.appProfileBosConfigId) {
            // 	isApp = true;
            // 	profileId = tokenInfo.profile.appProfileBosConfigId;
            // } else if (tokenInfo.profile.userProfileBosConfigId || tokenInfo.profile.profileId) {
            // 	isApp = false;
            // 	profileId = tokenInfo.profile.userProfileBosConfigId || tokenInfo.profile.profileId;
            // }
            const buildings = await (0, utils_1.getBuildingsAuthorizedToProfile)(tokenInfo);
            const data = utils_2.Utils.getReturnObj(null, buildings, "READ");
            return res.send(data);
        }
        catch (error) {
            const code = refusalCode(error);
            return res.status(code).send({
                statusCode: code,
                status: code,
                code,
                message: error.message,
            });
        }
    });
    app.get("/v1/building/:building_id", (req, res) => {
        const { building_id } = req.params;
    });
    app.post("/v1/oauth/token", bodyParser.json(), bodyParser.urlencoded({ extended: true }), expressMiddlewares_1.defaultBody, async (req, res) => {
        // res.redirect(307, `${PAM_BASE_URI}/auth`)
        try {
            let credential = req.body;
            if (Object.keys(credential).length <= 0)
                credential = formatViaHeader(req);
            if (!credential || Object.keys(credential).length <= 0)
                throw { code: constant_1.HTTP_CODES.BAD_REQUEST, message: "Bad request", description: "Bad request, please check your request" };
            const { code, data } = await services_1.AuthentificationService.getInstance().authenticate(credential);
            return res.status(code).send(formatResponse(data, credential));
        }
        catch (error) {
            if (error instanceof AuthError_1.OtherError)
                return res.status(error.code).send({ code: error.code, message: error.message, description: error.message });
            const status = error.code || constant_1.HTTP_CODES.UNAUTHORIZED;
            res.status(Number.isInteger(status) ? status : constant_1.HTTP_CODES.INTERNAL_ERROR).send({
                code: error.code || constant_1.HTTP_CODES.UNAUTHORIZED,
                message: error.code || "Invalid  client_id or client_secret",
                description: error.description || "Invalid credential",
            });
        }
    });
}
function formatResponse(data, credential) {
    return {
        client: {
            grants: ["authorization_code", "password", "refresh_token", "client_credentials"],
            _id: data.applicationId,
            name: data.name,
            scope: "read-write",
            redirect_uri: "",
            User: data.applicationId,
            client_secret: credential.client_secret,
            client_id: credential.client_id,
            created_at: new Date(data.createdToken * 1000).toISOString(),
            updated_at: new Date(data.createdToken * 1000).toISOString(),
            __v: 0,
        },
        user: data.applicationId,
        access_token: data.token,
        accessToken: data.token,
        accessTokenExpiresAt: new Date(data.expieredToken * 1000).toISOString(),
        scope: "read-write",
    };
}
function formatViaHeader(req) {
    const auth = req.headers.authorization || "";
    const [, authCode] = auth.split(" ");
    if (!authCode)
        return;
    const [clientId, clientSecret] = (0, atob_1.default)(authCode)?.split(":");
    return { clientId, clientSecret };
}
//# sourceMappingURL=index.js.map