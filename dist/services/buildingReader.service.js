"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildingReaderService = void 0;
const axios_1 = __importDefault(require("axios"));
const constant_1 = require("../constant");
const AuthError_1 = require("../security/AuthError");
const authentification_service_1 = require("./authentification.service");
// the answer (502) of a bos_config that could not check the token with auth; the 502 of a proxy says something else
const AUTH_LINK_ERROR = "Could not verify Auth platform request";
const REQUEST_TIMEOUT = 10000; // a building that does not answer must not hold the request
/**
 * Reads the buildings through the auth platform, without any token to store: auth signs a one-minute
 * authorization, only good for the summary of one bos_config, which checks it with auth.
 */
class BuildingReaderService {
    constructor() { }
    static getInstance() {
        if (!this.instance)
            this.instance = new BuildingReaderService();
        return this.instance;
    }
    /** The bos_config registered in auth that PAM may read. */
    async getAvailableBuildings() {
        const credential = await authentification_service_1.AuthentificationService.getInstance().getPamCredentials();
        if (!credential?.urlAdmin)
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_GATEWAY, "PAM n'est reliée à aucune plateforme d'auth");
        let data;
        try {
            data = await this._requestAuth("get", "/platforms/buildings/readable");
        }
        catch (error) {
            const status = axios_1.default.isAxiosError(error) ? error.response?.status : undefined;
            if (status === constant_1.HTTP_CODES.FORBIDDEN)
                throw new AuthError_1.OtherError(constant_1.HTTP_CODES.FORBIDDEN, "PAM ne peut pas lire les bâtiments : dans la plateforme d'auth, un administrateur doit donner à PAM le type « PAM »");
            if (status === constant_1.HTTP_CODES.NOT_FOUND)
                throw this._outdatedAuthError();
            console.warn("Could not list the buildings of auth:", status || error?.code || error?.message);
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_GATEWAY, "La plateforme d'auth ne répond pas, les bâtiments ne peuvent pas être lus");
        }
        if (!Array.isArray(data))
            throw this._outdatedAuthError();
        return data;
    }
    /** The live information of a building, with its address and the interfaces its bos_config accepts. */
    async readBuilding(authPlatformId) {
        let access;
        try {
            access = await this._requestAuth("post", `/platforms/buildings/${encodeURIComponent(authPlatformId)}/authorization`);
        }
        catch (error) {
            const status = axios_1.default.isAxiosError(error) ? error.response?.status : undefined;
            if (status === constant_1.HTTP_CODES.FORBIDDEN)
                return { accessDenied: true, deniedReason: "not-allowed" };
            if (status === constant_1.HTTP_CODES.NOT_FOUND)
                return { accessDenied: true, deniedReason: "not-registered" };
            console.warn("Could not get the authorization to read a building:", status || error?.code || error?.message);
            return {};
        }
        try {
            const { data } = await axios_1.default.get(`${access.apiUrl}/api/v1/building_summary`, {
                headers: { Authorization: access.authorization },
                timeout: REQUEST_TIMEOUT,
                maxRedirects: 0,
            });
            if (typeof data?.floors !== "number")
                return {}; // not a bos_config
            return {
                geographicFloor: data.floors,
                area: Number(data.area) || 0,
                indicators: Array.isArray(data.indicators) ? data.indicators : [],
                address: typeof data.address === "string" ? data.address : "",
                portalUrls: Array.isArray(data.portalUrls) ? data.portalUrls : [],
            };
        }
        catch (error) {
            const status = axios_1.default.isAxiosError(error) ? error.response?.status : undefined;
            if ([constant_1.HTTP_CODES.UNAUTHORIZED, constant_1.HTTP_CODES.FORBIDDEN].includes(status))
                return { accessDenied: true, deniedReason: "refused" };
            if (axios_1.default.isAxiosError(error) && error.response?.data?.message === AUTH_LINK_ERROR)
                return { accessDenied: true, deniedReason: "auth-link" };
            return {};
        }
    }
    _requestAuth(method, path) {
        return authentification_service_1.AuthentificationService.getInstance().withPlatformToken(({ urlAdmin, tokenPamToAdmin }) => axios_1.default.request({
            method,
            url: `${urlAdmin}${path}`,
            headers: { Authorization: `Bearer ${tokenPamToAdmin}` },
            timeout: REQUEST_TIMEOUT,
            maxRedirects: 0,
        })).then(({ data }) => data);
    }
    _outdatedAuthError() {
        return new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_GATEWAY, "La plateforme d'auth n'est pas à jour : elle ne sait pas encore lister les bâtiments");
    }
}
exports.BuildingReaderService = BuildingReaderService;
//# sourceMappingURL=buildingReader.service.js.map