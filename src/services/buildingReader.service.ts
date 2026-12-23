import axios from "axios";
import { HTTP_CODES } from "../constant";
import { IAvailableBuilding, IBuildingReading } from "../interfaces";
import { OtherError } from "../security/AuthError";
import { AuthentificationService } from "./authentification.service";

// the answer (502) of a bos_config that could not check the token with auth; the 502 of a proxy says something else
const AUTH_LINK_ERROR = "Could not verify Auth platform request";
const REQUEST_TIMEOUT = 10000; // a building that does not answer must not hold the request

/**
 * Reads the buildings through the auth platform, without any token to store: auth signs a one-minute
 * authorization, only good for the summary of one bos_config, which checks it with auth.
 */
export class BuildingReaderService {
    private static instance: BuildingReaderService;

    private constructor() { }

    public static getInstance(): BuildingReaderService {
        if (!this.instance) this.instance = new BuildingReaderService();
        return this.instance;
    }

    /** The bos_config registered in auth that PAM may read. */
    public async getAvailableBuildings(): Promise<IAvailableBuilding[]> {
        const credential = await AuthentificationService.getInstance().getPamCredentials();
        if (!credential?.urlAdmin) throw new OtherError(HTTP_CODES.BAD_GATEWAY, "PAM n'est reliée à aucune plateforme d'auth");

        let data: any;
        try {
            data = await this._requestAuth("get", "/platforms/buildings/readable");
        } catch (error) {
            const status = axios.isAxiosError(error) ? error.response?.status : undefined;
            if (status === HTTP_CODES.FORBIDDEN) throw new OtherError(HTTP_CODES.FORBIDDEN, "PAM ne peut pas lire les bâtiments : dans la plateforme d'auth, un administrateur doit donner à PAM le type « PAM »");
            if (status === HTTP_CODES.NOT_FOUND) throw this._outdatedAuthError();
            console.warn("Could not list the buildings of auth:", status || error?.code || error?.message);
            throw new OtherError(HTTP_CODES.BAD_GATEWAY, "La plateforme d'auth ne répond pas, les bâtiments ne peuvent pas être lus");
        }

        if (!Array.isArray(data)) throw this._outdatedAuthError();
        return data;
    }

    /** The live information of a building, with its address and the interfaces its bos_config accepts. */
    public async readBuilding(authPlatformId: string): Promise<IBuildingReading> {
        let access: { authorization: string; apiUrl: string };
        try {
            access = await this._requestAuth("post", `/platforms/buildings/${encodeURIComponent(authPlatformId)}/authorization`);
        } catch (error) {
            const status = axios.isAxiosError(error) ? error.response?.status : undefined;
            if (status === HTTP_CODES.FORBIDDEN) return { accessDenied: true, deniedReason: "not-allowed" };
            if (status === HTTP_CODES.NOT_FOUND) return { accessDenied: true, deniedReason: "not-registered" };
            console.warn("Could not get the authorization to read a building:", status || error?.code || error?.message);
            return {};
        }

        try {
            const { data } = await axios.get(`${access.apiUrl}/api/v1/building_summary`, {
                headers: { Authorization: access.authorization },
                timeout: REQUEST_TIMEOUT,
                maxRedirects: 0,
            });
            if (typeof data?.floors !== "number") return {}; // not a bos_config

            return {
                geographicFloor: data.floors,
                area: Number(data.area) || 0,
                indicators: Array.isArray(data.indicators) ? data.indicators : [],
                address: typeof data.address === "string" ? data.address : "",
                portalUrls: Array.isArray(data.portalUrls) ? data.portalUrls : [],
            };
        } catch (error) {
            const status = axios.isAxiosError(error) ? error.response?.status : undefined;
            if ([HTTP_CODES.UNAUTHORIZED, HTTP_CODES.FORBIDDEN].includes(status)) return { accessDenied: true, deniedReason: "refused" };
            if (axios.isAxiosError(error) && error.response?.data?.message === AUTH_LINK_ERROR) return { accessDenied: true, deniedReason: "auth-link" };
            return {};
        }
    }

    private _requestAuth(method: "get" | "post", path: string): Promise<any> {
        return AuthentificationService.getInstance().withPlatformToken(({ urlAdmin, tokenPamToAdmin }) => axios.request({
            method,
            url: `${urlAdmin}${path}`,
            headers: { Authorization: `Bearer ${tokenPamToAdmin}` },
            timeout: REQUEST_TIMEOUT,
            maxRedirects: 0,
        })).then(({ data }) => data);
    }

    private _outdatedAuthError(): OtherError {
        return new OtherError(HTTP_CODES.BAD_GATEWAY, "La plateforme d'auth n'est pas à jour : elle ne sait pas encore lister les bâtiments");
    }
}
