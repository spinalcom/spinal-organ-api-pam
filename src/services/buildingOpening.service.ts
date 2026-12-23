import axios from "axios";
import { HTTP_CODES } from "../constant";
import { IBuilding, IBuildingOpening } from "../interfaces";
import { OtherError } from "../security/AuthError";
import { parseHttpUrl } from "../utils/buildingUtils";
import { AuthentificationService } from "./authentification.service";

const REQUEST_TIMEOUT = 15000; // auth asks the bos_config before it answers
const OUTDATED_AUTH = "La plateforme d'auth n'est pas à jour : elle ne sait pas encore ouvrir le portail d'un bâtiment";

const REFUSALS: Record<string, { code: number; message: string }> = {
    PLATFORM_PROFILE_REQUIRED: { code: HTTP_CODES.FORBIDDEN, message: "Votre compte n'a pas accès à ce bâtiment : dans la plateforme d'auth, un administrateur doit vous donner un profil sur ce bos_config" },
    PASSWORD_CHANGE_REQUIRED: { code: HTTP_CODES.FORBIDDEN, message: "Vous devez d'abord changer votre mot de passe" },
    BUILDINGS_READ_NOT_ALLOWED: { code: HTTP_CODES.FORBIDDEN, message: "PAM ne peut pas ouvrir les bâtiments : dans la plateforme d'auth, un administrateur doit donner à PAM le type « PAM »" },
    BUILDING_NOT_FOUND: { code: HTTP_CODES.NOT_FOUND, message: "Ce bâtiment n'est plus connecté à la plateforme d'auth" },
    PORTAL_NOT_ACCEPTED: { code: HTTP_CODES.BAD_GATEWAY, message: "Le bos_config de ce bâtiment ne répond pas, ou n'accepte pas l'URL de ce portail (CORS_ALLOWED_ORIGINS)" },
};

/**
 * Opens the portal of a building for the user of PAM. Auth checks the access of the user and gives a link
 * that works once, in this browser; the building then has a session of its own.
 */
export class BuildingOpeningService {
    private static instance: BuildingOpeningService;

    private constructor() { }

    public static getInstance(): BuildingOpeningService {
        if (!this.instance) this.instance = new BuildingOpeningService();
        return this.instance;
    }

    public async open({ bosUrl, authPlatformId }: IBuilding, userToken: string): Promise<IBuildingOpening> {
        if (!parseHttpUrl(bosUrl)) throw new OtherError(HTTP_CODES.BAD_REQUEST, "L'URL du portail de ce bâtiment n'est pas connue");

        const signInOnPortal = { url: bosUrl, signedIn: false };
        if (!authPlatformId) return signInOnPortal;

        try {
            return await AuthentificationService.getInstance().withPlatformToken(async ({ urlAdmin, tokenPamToAdmin }) => {
                const { data } = await axios.post(
                    `${urlAdmin}/platforms/buildings/${encodeURIComponent(authPlatformId)}/opening`,
                    { token: userToken, clientUrl: new URL(bosUrl).origin },
                    { headers: { Authorization: `Bearer ${tokenPamToAdmin}` }, timeout: REQUEST_TIMEOUT, maxRedirects: 0 },
                );
                if (typeof data?.id !== "string" || !data.id) throw new OtherError(HTTP_CODES.BAD_GATEWAY, OUTDATED_AUTH);
                return { url: `${urlAdmin}/tokens/redirect/${encodeURIComponent(data.id)}`, signedIn: true };
            });
        } catch (error) {
            if (!axios.isAxiosError(error)) throw error;

            const reason = (error.response?.data as any)?.error;
            // an account of PAM only, such as its local administrator, is unknown to auth
            if (reason === "USER_SESSION_INVALID") return signInOnPortal;
            const refusal = Object.prototype.hasOwnProperty.call(REFUSALS, reason) ? REFUSALS[reason] : undefined;
            if (refusal) throw new OtherError(refusal.code, refusal.message);
            if (error.response?.status === HTTP_CODES.NOT_FOUND) throw new OtherError(HTTP_CODES.BAD_GATEWAY, OUTDATED_AUTH);

            console.warn("Could not open the portal of a building:", error.response?.status || error.code);
            throw new OtherError(HTTP_CODES.BAD_GATEWAY, "La plateforme d'auth ne répond pas, le portail ne peut pas être ouvert");
        }
    }
}
