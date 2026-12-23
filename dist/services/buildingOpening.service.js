"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuildingOpeningService = void 0;
const axios_1 = __importDefault(require("axios"));
const constant_1 = require("../constant");
const AuthError_1 = require("../security/AuthError");
const buildingUtils_1 = require("../utils/buildingUtils");
const authentification_service_1 = require("./authentification.service");
const REQUEST_TIMEOUT = 15000; // auth asks the bos_config before it answers
const OUTDATED_AUTH = "La plateforme d'auth n'est pas à jour : elle ne sait pas encore ouvrir le portail d'un bâtiment";
const REFUSALS = {
    PLATFORM_PROFILE_REQUIRED: { code: constant_1.HTTP_CODES.FORBIDDEN, message: "Votre compte n'a pas accès à ce bâtiment : dans la plateforme d'auth, un administrateur doit vous donner un profil sur ce bos_config" },
    PASSWORD_CHANGE_REQUIRED: { code: constant_1.HTTP_CODES.FORBIDDEN, message: "Vous devez d'abord changer votre mot de passe" },
    BUILDINGS_READ_NOT_ALLOWED: { code: constant_1.HTTP_CODES.FORBIDDEN, message: "PAM ne peut pas ouvrir les bâtiments : dans la plateforme d'auth, un administrateur doit donner à PAM le type « PAM »" },
    BUILDING_NOT_FOUND: { code: constant_1.HTTP_CODES.NOT_FOUND, message: "Ce bâtiment n'est plus connecté à la plateforme d'auth" },
    PORTAL_NOT_ACCEPTED: { code: constant_1.HTTP_CODES.BAD_GATEWAY, message: "Le bos_config de ce bâtiment ne répond pas, ou n'accepte pas l'URL de ce portail (CORS_ALLOWED_ORIGINS)" },
};
/**
 * Opens the portal of a building for the user of PAM. Auth checks the access of the user and gives a link
 * that works once, in this browser; the building then has a session of its own.
 */
class BuildingOpeningService {
    constructor() { }
    static getInstance() {
        if (!this.instance)
            this.instance = new BuildingOpeningService();
        return this.instance;
    }
    async open({ bosUrl, authPlatformId }, userToken) {
        if (!(0, buildingUtils_1.parseHttpUrl)(bosUrl))
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_REQUEST, "L'URL du portail de ce bâtiment n'est pas connue");
        const signInOnPortal = { url: bosUrl, signedIn: false };
        if (!authPlatformId)
            return signInOnPortal;
        try {
            return await authentification_service_1.AuthentificationService.getInstance().withPlatformToken(async ({ urlAdmin, tokenPamToAdmin }) => {
                const { data } = await axios_1.default.post(`${urlAdmin}/platforms/buildings/${encodeURIComponent(authPlatformId)}/opening`, { token: userToken, clientUrl: new URL(bosUrl).origin }, { headers: { Authorization: `Bearer ${tokenPamToAdmin}` }, timeout: REQUEST_TIMEOUT, maxRedirects: 0 });
                if (typeof data?.id !== "string" || !data.id)
                    throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_GATEWAY, OUTDATED_AUTH);
                return { url: `${urlAdmin}/tokens/redirect/${encodeURIComponent(data.id)}`, signedIn: true };
            });
        }
        catch (error) {
            if (!axios_1.default.isAxiosError(error))
                throw error;
            const reason = error.response?.data?.error;
            // an account of PAM only, such as its local administrator, is unknown to auth
            if (reason === "USER_SESSION_INVALID")
                return signInOnPortal;
            const refusal = Object.prototype.hasOwnProperty.call(REFUSALS, reason) ? REFUSALS[reason] : undefined;
            if (refusal)
                throw new AuthError_1.OtherError(refusal.code, refusal.message);
            if (error.response?.status === constant_1.HTTP_CODES.NOT_FOUND)
                throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_GATEWAY, OUTDATED_AUTH);
            console.warn("Could not open the portal of a building:", error.response?.status || error.code);
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_GATEWAY, "La plateforme d'auth ne répond pas, le portail ne peut pas être ouvert");
        }
    }
}
exports.BuildingOpeningService = BuildingOpeningService;
//# sourceMappingURL=buildingOpening.service.js.map