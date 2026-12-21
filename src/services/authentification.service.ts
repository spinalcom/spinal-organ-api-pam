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

import { IAdminCredential, IAppCredential, IApplicationToken, IBuilding, IOAuth2Credential, IPamCredential, IUserCredential, IUserToken } from "../interfaces";
import axios from "axios";
import { SpinalGraph } from "spinal-env-viewer-graph-service";
import { ADMIN_CREDENTIAL_CONTEXT_NAME, ADMIN_CREDENTIAL_CONTEXT_TYPE, PAM_CREDENTIAL_CONTEXT_NAME, PAM_CREDENTIAL_CONTEXT_TYPE, HTTP_CODES } from "../constant";
import { v4 as uuidv4 } from 'uuid';
import { UserListService } from "./userList.services";
import { getRequestBody, getOrCreateContext } from "../utils/authPlatformUtils";
import { SpinalCodeUniqueService } from "./spinalCodeUnique.service";
import { OtherError } from "../security/AuthError";
import { AppListService } from "./appConnectedList.service";
import { decryptPlatformClientSecret, encryptPlatformClientSecret } from "../security/platformClientSecret";


import { derivePamKey } from "../security/pamKeys";
const jwt = require('jsonwebtoken');


export class AuthentificationService {
    private static instance: AuthentificationService;
    public authPlatformIsConnected: boolean = false;
    private platformTokenRenewal?: Promise<{ token: string; code: number }>;
    graph: SpinalGraph;

    private constructor() { }

    public static getInstance(): AuthentificationService {
        if (!this.instance) this.instance = new AuthentificationService();
        return this.instance;
    }

    async init(graph: SpinalGraph) {
        this.graph = graph;
    }

    public async createRedirectLinkToBosConfig(buildIngInfo: IBuilding, token: string): Promise<string> {
        const body = {};
        const pamCredential = await this.getPamCredentials();
        if (!pamCredential) throw new Error("No auth platform registered, register one and retry !");

        if (pamCredential.urlAdmin.endsWith("/"))
            pamCredential.urlAdmin = pamCredential.urlAdmin.replace(/\/$/, () => "") // Ensure the URL does not end with a slash


        const data = {
            // TokenBosAdmin: pamCredential.tokenPamToAdmin,
            // platformId: pamCredential.idPlateform,
            bosurl: buildIngInfo.bosUrl,
            bosApiUrl: buildIngInfo.apiUrl,
            // buildingId: buildIngInfo.id,
            token
        }

        return axios.post(`${pamCredential.urlAdmin}/tokens/generate_redirect_url`, data).then((result) => {
            // console.log("result data", result.data)
            const sessionId = result.data.sessionId;
            if (!sessionId) return pamCredential.urlAdmin + "/tokens/redirect/error" // edit this to return an error url

            return `${pamCredential.urlAdmin}/tokens/redirect/${sessionId}` // edit this to return result.data.url
        })
    }

    public consumeCodeUnique(code: string): Promise<any> {
        try {
            return SpinalCodeUniqueService.getInstance().consumeCode(code);
        } catch (error) {
            throw new OtherError(HTTP_CODES.BAD_REQUEST, "Code unique not valid");
        }
    }

    public async authenticate(info: IUserCredential | IAppCredential | IOAuth2Credential): Promise<{ code: number; data: string | IApplicationToken | IUserToken }> {
        const isUser = "userName" in info && "password" in info ? true : false;

        if (isUser) {
            return UserListService.getInstance().authenticateUser(<IUserCredential>info);
        }
        const appInfo: any = this._formatInfo(<any>info);
        return AppListService.getInstance().authenticateApplication(appInfo)
    }

    /**
     * Registers the PAM platform in the authentication platform.
     * 
     * @param authApiUrl - The URL of the authentication API.
     * @param clientId - The PAM client ID for authentication.
     * @param clientSecret - The PAM client secret for authentication.
     * @returns A promise that resolves to the saved PAM credential.
     * @throws Error if any of the parameters are invalid or registration fails.
     */
    public registerPamInAuthPlatform(authApiUrl: string, clientId: string, clientSecret: string): Promise<IPamCredential> {

        // Ensure the URL starts with http:// or https://
        if (!authApiUrl || !(/^https?:\/\//.test(authApiUrl))) throw new Error("AUTH_SERVER_URL is not valid!");
        if (!clientId) throw new Error("AUTH_CLIENT_ID is not valid!");
        if (!clientSecret) throw new Error("AUTH_CLIENT_SECRET is not valid!");


        authApiUrl = authApiUrl.endsWith("/") ? authApiUrl.replace(/\/$/, () => "") : authApiUrl; // Ensure the URL ends with a slash

        const encryptedClientSecret = this._encryptClientSecret(clientSecret, authApiUrl, clientId);

        return axios.post(authApiUrl + "/register", { clientId, clientSecret }, { timeout: 10_000, maxRedirects: 0 })
            .then(async (result) => {
                if (result.data?.error) throw new Error(result.data.error);
                this.authPlatformIsConnected = true;
                // the client secret is kept (encrypted) to renew the platform token (Auth secure-cookie)
                const responseData = Object.assign({}, result.data, { url: authApiUrl, clientId, encryptedClientSecret });

                // save PAM credential in the graph, it will be used to send data to auth platform
                const pamInfo = await this._saveOrEditPamCredentials(responseData);
                return pamInfo;
            }).catch((e) => {
                this.authPlatformIsConnected = false;
                throw new Error(e.message);
            })
    }

    /**
 * Retrieves PAM authorization credentials from the graph.
 * @description authorization credentials are used to authenticate the PAM platform in the authAdmin platform.
 * @return {*}  {Promise<IPamCredential>}
 * @memberof AuthentificationService
 */
    public async getPamCredentials(): Promise<IPamCredential> {
        let context = await this.graph.getContext(PAM_CREDENTIAL_CONTEXT_NAME);
        if (!context) return;

        return this._publicPamCredential(context.info.get());
    }

    private _publicPamCredential({ encryptedClientSecret, clientSecret, ...credential }: IPamCredential & { encryptedClientSecret?: string; clientSecret?: string }): IPamCredential {
        return { ...credential, hasClientSecret: !!encryptedClientSecret };
    }

    private _encryptClientSecret(secret: string, url: string, clientId: string): string {
        if (!clientId || !secret || Buffer.byteLength(secret) > 512) throw new OtherError(HTTP_CODES.BAD_REQUEST, "Invalid platform client credentials");
        return encryptPlatformClientSecret(secret, url.replace(/\/+$/, ""), clientId);
    }

    private async _readPlatformClientSecret(url: string, clientId: string): Promise<string | undefined> {
        const context = await this.graph.getContext(PAM_CREDENTIAL_CONTEXT_NAME);
        const encrypted = context?.info.encryptedClientSecret?.get();
        if (!encrypted) return undefined;
        return decryptPlatformClientSecret(encrypted, url.replace(/\/+$/, ""), clientId);
    }

    /**
     * Saves (or replaces) the platform client secret of the registered Auth platform, after checking
     * it against Auth: for a PAM registered before this version, or after a secret rotation in Auth.
     */
    public async savePlatformClientSecret(clientSecret: string): Promise<IPamCredential> {
        const context = await this.graph.getContext(PAM_CREDENTIAL_CONTEXT_NAME);
        const existing = context?.info.get();
        if (!existing?.urlAdmin || !existing.clientId) throw new OtherError(HTTP_CODES.NOT_FOUND, "No authentication platform registered");

        const encryptedClientSecret = this._encryptClientSecret(clientSecret, existing.urlAdmin, existing.clientId);
        const token = await this._requestPlatformToken(existing.urlAdmin, { clientId: existing.clientId, clientSecret });
        await this._saveOrEditPamCredentials({ encryptedClientSecret, token });
        return this.getPamCredentials();
    }

    /**
     * Runs a request to Auth with the platform token, renewed first when it is expired, and once
     * more when Auth rejects it as invalid.
     */
    public async withPlatformToken<T>(request: (credential: IPamCredential & { urlAdmin: string }) => Promise<T>, { invalidTokenIsPlatformToken = false } = {}): Promise<T> {
        const credential = await this.getPamCredentials();
        if (!credential?.urlAdmin) throw new OtherError(HTTP_CODES.UNAUTHORIZED, "No authentication platform credential registered");

        const urlAdmin = credential.urlAdmin.replace(/\/$/, "");
        const currentToken = credential.tokenPamToAdmin;
        // the expiry is only a renewal hint: Auth checks the token itself
        const decoded: any = currentToken && jwt.decode(currentToken);
        const expiresAt = decoded?.exp;
        if (!currentToken || (typeof expiresAt === "number" && expiresAt <= Math.floor(Date.now() / 1000) + 5)) {
            const { token } = await this.updatePamTokenInAuthPlatform(currentToken);
            return request({ ...credential, urlAdmin, tokenPamToAdmin: token });
        }

        try {
            return await request({ ...credential, urlAdmin });
        } catch (error) {
            if (!axios.isAxiosError(error) || error.response?.status !== HTTP_CODES.UNAUTHORIZED) throw error;
            const { error: message, errorCode } = (error.response.data ?? {}) as any;
            const platformAuthFailure = errorCode === "AUTH_ERROR" && ["INVALID_TOKEN", "jwt expired", "invalid signature", "invalid token", "jwt malformed", "Invalid token: access token has expired"].includes(message);
            if (!platformAuthFailure && !(invalidTokenIsPlatformToken && message === "INVALID_TOKEN")) throw error;
            const { token } = await this.updatePamTokenInAuthPlatform(currentToken);
            return request({ ...credential, urlAdmin, tokenPamToAdmin: token });
        }
    }

    /**
     * Checks with Auth that a request signed "AuthPlatform <token>" comes from Auth (Auth secure-cookie
     * signs its calls to the platform: data synchronisation and login configuration).
     */
    public async verifyAuthPlatformRequest(token: string, operation: "sync" | "login-config"): Promise<boolean> {
        try {
            const { data } = await this.withPlatformToken((credential) => axios.post<{ valid: boolean }>(
                `${credential.urlAdmin}/platforms/verifyBosRequest`,
                { token, operation },
                { headers: { Authorization: `Bearer ${credential.tokenPamToAdmin}` }, timeout: 5_000, maxRedirects: 0 },
            ));
            if (data?.valid !== true) throw new Error("Missing token verification result");
            return true;
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === HTTP_CODES.FORBIDDEN) return false;
            console.warn("Could not verify Auth platform request:", axios.isAxiosError(error) ? error.response?.status || error.code : error?.message);
            throw new OtherError(HTTP_CODES.BAD_GATEWAY, "Could not verify Auth platform request");
        }
    }


    /**
     * Updates the PAM token in the authentication platform.
     * @returns A promise that resolves to the updated token data.
     * @memberof AuthentificationService
     */
    public async updatePamTokenInAuthPlatform(rejectedToken?: string): Promise<{ token: string; code: number }> {
        if (this.platformTokenRenewal) return this.platformTokenRenewal;
        this.platformTokenRenewal = this._renewPamToken(rejectedToken);
        try {
            return await this.platformTokenRenewal;
        } finally {
            this.platformTokenRenewal = undefined;
        }
    }

    private async _renewPamToken(rejectedToken?: string): Promise<{ token: string; code: number }> {
        const pamCredentials = await this.getPamCredentials();
        if (!pamCredentials?.urlAdmin || !pamCredentials.clientId) throw new OtherError(HTTP_CODES.UNAUTHORIZED, "No auth platform registered, register one and retry !");

        const { urlAdmin, clientId, tokenPamToAdmin } = pamCredentials;
        // another request already renewed it
        if (rejectedToken && tokenPamToAdmin && tokenPamToAdmin !== rejectedToken) return { token: tokenPamToAdmin, code: HTTP_CODES.OK };

        const clientSecret = await this._readPlatformClientSecret(urlAdmin, clientId);
        if (!clientSecret && !tokenPamToAdmin) throw new OtherError(HTTP_CODES.UNAUTHORIZED, "Save the platform client secret in PAM to recover the platform token");

        const body = clientSecret ? { clientId, clientSecret } : { clientId, token: tokenPamToAdmin };
        const token = await this._requestPlatformToken(urlAdmin, body);
        await this._saveOrEditPamCredentials({ token });
        return { token, code: HTTP_CODES.OK };
    }

    private async _requestPlatformToken(url: string, body: { clientId: string } & ({ clientSecret: string } | { token: string })): Promise<string> {
        const usesSecret = "clientSecret" in body;
        const endpoint = `${url.replace(/\/+$/, "")}/platforms/${usesSecret ? "renewPlatformToken" : "updatePlatformToken"}`;
        const { data } = await axios.post<{ token?: string; error?: string }>(endpoint, body, {
            headers: { "Content-Type": "application/json" },
            timeout: 10_000,
            maxRedirects: 0,
        }).catch((error) => {
            if (!axios.isAxiosError(error)) throw error;
            const rejected = error.response?.status === HTTP_CODES.UNAUTHORIZED;
            throw new OtherError(rejected ? HTTP_CODES.UNAUTHORIZED : HTTP_CODES.BAD_GATEWAY,
                rejected && usesSecret ? "Auth rejected the platform client credentials" :
                    rejected ? "Auth refused the token renewal: save the platform client secret in PAM" :
                        "Auth platform token renewal request failed");
        });
        if (data?.error) throw new OtherError(HTTP_CODES.BAD_GATEWAY, data.error);
        if (typeof data?.token !== "string" || !data.token) throw new OtherError(HTTP_CODES.BAD_GATEWAY, "Auth did not return a replacement platform token");
        return data.token;
    }

    /**
     * Saves or edits PAM credentials in the graph.
     *
     * @private
     * @param {*} bosCredential
     * @return {*}  {Promise<IPamCredential>}
     * @memberof AuthentificationService
     */
    private async _saveOrEditPamCredentials(bosCredential: any): Promise<IPamCredential> {
        const context = await getOrCreateContext(this.graph, PAM_CREDENTIAL_CONTEXT_NAME, PAM_CREDENTIAL_CONTEXT_TYPE);

        // Map the keys of bosCredential to the keys used in the graph context
        const keysUsedInGraph = {
            token: "tokenPamToAdmin",
            TokenBosAdmin: "tokenPamToAdmin",
            name: "pamName",
            id: "idPlateform",
            url: "urlAdmin",
            clientId: "clientId",
            encryptedClientSecret: "encryptedClientSecret"
        } as const;

        for (const key in bosCredential) {
            if (bosCredential.hasOwnProperty(key)) {
                const mappedKey = keysUsedInGraph[key];
                if (mappedKey && bosCredential[key] !== undefined) {
                    const value = bosCredential[key];
                    if (typeof context.info[mappedKey] === "undefined") context.info.add_attr({ [mappedKey]: value });
                    else context.info[mappedKey].set(value);
                }
            }
        }

        return context.info.get();
    }


    /**
     * Disconnects the PAM platform from the authentication platform.
     * @returns A promise that resolves to an object indicating whether the disconnection was successful.
     * @memberof AuthentificationService
     */
    public async disconnectPamFromAuthPlateform() {

        // send disconnect request to authAdmin platform


        await this.deletePamCredentialsFromGraph();
        await this.deleteAuthCredentialsFromGraph();

        return { removed: true }
    }

    /**
     * Deletes PAM credentials from the graph.
     * @private
     * @return {*}  {Promise<void>}
     * @memberof AuthentificationService
     */
    private async deletePamCredentialsFromGraph(): Promise<void> {
        let context = await this.graph.getContext(PAM_CREDENTIAL_CONTEXT_NAME);
        if (context) return context.removeFromGraph();
    }



    /**
     * Deletes Auth Platform credentials from the graph.
     * @private
     * @return {*}  {Promise<void>}
     * @memberof AuthentificationService
     */
    private async deleteAuthCredentialsFromGraph() {
        let adminContext = await this.graph.getContext(ADMIN_CREDENTIAL_CONTEXT_NAME);
        if (adminContext) await adminContext.removeFromGraph();
    }



    /**
     * Creates a new token for the admin server and saves it in the graph.
     * @return {*}  {Promise<IAdminCredential>}
     * @memberof AuthentificationService
     */
    public async createAuthPlatformCredentials(): Promise<IAdminCredential> {

        await this.deleteAuthCredentialsFromGraph(); // Ensure no previous credentials exist

        const clientId = uuidv4();
        const token = jwt.sign({ clientId, type: 'ADMIN SERVER' }, derivePamKey("jwt-signing")); // key of this install (PAM_TOKEN_SECRET), no longer a key published in the source // Generate a new token for the admin server

        return this.saveOrEditAuthCredentials({ idPlatformOfAdmin: clientId, TokenAdminToPam: token })
    }

    /**
     * Creates a new (or update if exists) the auth plateform credentials in the graph.
     * @return {*}  {Promise<IAdminCredential>}
     * @memberof AuthentificationService
     */
    public async saveOrEditAuthCredentials(authCredentials: IAdminCredential): Promise<IAdminCredential> {
        const context = await getOrCreateContext(this.graph, ADMIN_CREDENTIAL_CONTEXT_NAME, ADMIN_CREDENTIAL_CONTEXT_TYPE);

        for (const key in authCredentials) {
            if (authCredentials.hasOwnProperty(key)) {
                const value = authCredentials[key];
                if (typeof context.info[key] === "undefined") context.info.add_attr({ [key]: value });
                else context.info[key].set(value);
            }
        }

        return authCredentials;
    }


    /**
     * Retrieves Auth Platform credentials from the graph.
     * @returns A promise that resolves to the admin credentials, or undefined if not found.
     * @memberof AuthentificationService
     */
    public async getAuthCredentials(): Promise<IAdminCredential> {
        let context = await this.graph.getContext(ADMIN_CREDENTIAL_CONTEXT_NAME);
        if (!context) return;

        return context.info.get();
    }


    /**
     * Sends PAM informations (profiles list, organ list) to the authentication platform. 
     * 
     * @param {boolean} [update=false]
     * @return {*} 
     * @memberof AuthentificationService
     */
    public async sendPamInfoToAuth(update: boolean = false, retried: boolean = false) {
        const pamCredential = await this.getPamCredentials();
        if (!pamCredential) throw new Error("No auth platform registered, register one and retry !");

        const authCredential = await this._getOrCreateAdminCredential(true); // create admin credential if not exist;
        if (!authCredential) throw new Error("No admin registered, register an admin and retry !");


        // the platform token travels in the body: renewed first when it has expired
        return this.withPlatformToken(async (credential) => {
            const data = await getRequestBody(update, credential, authCredential);
            return axios.put(`${credential.urlAdmin}/register`, data, {
                headers: { 'Content-Type': 'application/json' },
                timeout: 15_000,
                maxRedirects: 0,
            });
        }).catch(async (err) => {
            if (err?.response?.status === HTTP_CODES.UNAUTHORIZED && !retried) { // the token was refused: renew it once
                await this.updatePamTokenInAuthPlatform(pamCredential.tokenPamToAdmin);
                return this.sendPamInfoToAuth(update, true);
            }
            throw err;
        });
    }

    /**
     * Retrieves or creates admin credentials.
     * @private
     * @param {boolean} [createIfNotExist=false]
     * @return {*}  {Promise<IAdminCredential>}
     * @memberof AuthentificationService
     */
    private async _getOrCreateAdminCredential(createIfNotExist: boolean = false): Promise<IAdminCredential> {
        const credentials = await this.getAuthCredentials();
        if (credentials) return credentials;

        if (createIfNotExist) return this.createAuthPlatformCredentials();
    }


    private _formatInfo(info: IAppCredential | IOAuth2Credential): IAppCredential {
        const obj: any = { clientId: undefined, clientSecret: undefined };
        if ("client_id" in info) {
            // info["clientId"] = info["client_id"]
            // delete info.client_id;
            obj.clientId = info["client_id"];
        }

        if ("client_secret" in info) {
            // info["clientSecret"] = info["client_secret"]
            // delete info.client_secret;
            obj.clientSecret = info["client_secret"];
        }

        return (obj.clientId && obj.clientSecret ? obj : info) as IAppCredential;
    }

}


