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
exports.AuthentificationService = void 0;
const axios_1 = __importDefault(require("axios"));
const constant_1 = require("../constant");
const uuid_1 = require("uuid");
const userList_services_1 = require("./userList.services");
const authPlatformUtils_1 = require("../utils/authPlatformUtils");
const spinalCodeUnique_service_1 = require("./spinalCodeUnique.service");
const AuthError_1 = require("../security/AuthError");
const appConnectedList_service_1 = require("./appConnectedList.service");
const platformClientSecret_1 = require("../security/platformClientSecret");
const pamKeys_1 = require("../security/pamKeys");
const jwt = require('jsonwebtoken');
class AuthentificationService {
    constructor() {
        this.authPlatformIsConnected = false;
    }
    static getInstance() {
        if (!this.instance)
            this.instance = new AuthentificationService();
        return this.instance;
    }
    async init(graph) {
        this.graph = graph;
    }
    async createRedirectLinkToBosConfig(buildIngInfo, token) {
        const body = {};
        const pamCredential = await this.getPamCredentials();
        if (!pamCredential)
            throw new Error("No auth platform registered, register one and retry !");
        if (pamCredential.urlAdmin.endsWith("/"))
            pamCredential.urlAdmin = pamCredential.urlAdmin.replace(/\/$/, () => ""); // Ensure the URL does not end with a slash
        const data = {
            // TokenBosAdmin: pamCredential.tokenPamToAdmin,
            // platformId: pamCredential.idPlateform,
            bosurl: buildIngInfo.bosUrl,
            bosApiUrl: buildIngInfo.apiUrl,
            // buildingId: buildIngInfo.id,
            token
        };
        return axios_1.default.post(`${pamCredential.urlAdmin}/tokens/generate_redirect_url`, data).then((result) => {
            // console.log("result data", result.data)
            const sessionId = result.data.sessionId;
            if (!sessionId)
                return pamCredential.urlAdmin + "/tokens/redirect/error"; // edit this to return an error url
            return `${pamCredential.urlAdmin}/tokens/redirect/${sessionId}`; // edit this to return result.data.url
        });
    }
    consumeCodeUnique(code) {
        try {
            return spinalCodeUnique_service_1.SpinalCodeUniqueService.getInstance().consumeCode(code);
        }
        catch (error) {
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_REQUEST, "Code unique not valid");
        }
    }
    async authenticate(info) {
        const isUser = "userName" in info && "password" in info ? true : false;
        if (isUser) {
            return userList_services_1.UserListService.getInstance().authenticateUser(info);
        }
        const appInfo = this._formatInfo(info);
        return appConnectedList_service_1.AppListService.getInstance().authenticateApplication(appInfo);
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
    registerPamInAuthPlatform(authApiUrl, clientId, clientSecret) {
        // Ensure the URL starts with http:// or https://
        if (!authApiUrl || !(/^https?:\/\//.test(authApiUrl)))
            throw new Error("AUTH_SERVER_URL is not valid!");
        if (!clientId)
            throw new Error("AUTH_CLIENT_ID is not valid!");
        if (!clientSecret)
            throw new Error("AUTH_CLIENT_SECRET is not valid!");
        authApiUrl = authApiUrl.endsWith("/") ? authApiUrl.replace(/\/$/, () => "") : authApiUrl; // Ensure the URL ends with a slash
        const encryptedClientSecret = this._encryptClientSecret(clientSecret, authApiUrl, clientId);
        return axios_1.default.post(authApiUrl + "/register", { clientId, clientSecret }, { timeout: 10_000, maxRedirects: 0 })
            .then(async (result) => {
            if (result.data?.error)
                throw new Error(result.data.error);
            this.authPlatformIsConnected = true;
            // the client secret is kept (encrypted) to renew the platform token (Auth secure-cookie)
            const responseData = Object.assign({}, result.data, { url: authApiUrl, clientId, encryptedClientSecret });
            // save PAM credential in the graph, it will be used to send data to auth platform
            const pamInfo = await this._saveOrEditPamCredentials(responseData);
            return pamInfo;
        }).catch((e) => {
            this.authPlatformIsConnected = false;
            throw new Error(e.message);
        });
    }
    /**
 * Retrieves PAM authorization credentials from the graph.
 * @description authorization credentials are used to authenticate the PAM platform in the authAdmin platform.
 * @return {*}  {Promise<IPamCredential>}
 * @memberof AuthentificationService
 */
    async getPamCredentials() {
        let context = await this.graph.getContext(constant_1.PAM_CREDENTIAL_CONTEXT_NAME);
        if (!context)
            return;
        return this._publicPamCredential(context.info.get());
    }
    _publicPamCredential({ encryptedClientSecret, clientSecret, ...credential }) {
        return { ...credential, hasClientSecret: !!encryptedClientSecret };
    }
    _encryptClientSecret(secret, url, clientId) {
        if (!clientId || !secret || Buffer.byteLength(secret) > 512)
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_REQUEST, "Invalid platform client credentials");
        return (0, platformClientSecret_1.encryptPlatformClientSecret)(secret, url.replace(/\/+$/, ""), clientId);
    }
    async _readPlatformClientSecret(url, clientId) {
        const context = await this.graph.getContext(constant_1.PAM_CREDENTIAL_CONTEXT_NAME);
        const encrypted = context?.info.encryptedClientSecret?.get();
        if (!encrypted)
            return undefined;
        return (0, platformClientSecret_1.decryptPlatformClientSecret)(encrypted, url.replace(/\/+$/, ""), clientId);
    }
    /**
     * Saves (or replaces) the platform client secret of the registered Auth platform, after checking
     * it against Auth: for a PAM registered before this version, or after a secret rotation in Auth.
     */
    async savePlatformClientSecret(clientSecret) {
        const context = await this.graph.getContext(constant_1.PAM_CREDENTIAL_CONTEXT_NAME);
        const existing = context?.info.get();
        if (!existing?.urlAdmin || !existing.clientId)
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.NOT_FOUND, "No authentication platform registered");
        const encryptedClientSecret = this._encryptClientSecret(clientSecret, existing.urlAdmin, existing.clientId);
        const token = await this._requestPlatformToken(existing.urlAdmin, { clientId: existing.clientId, clientSecret });
        await this._saveOrEditPamCredentials({ encryptedClientSecret, token });
        return this.getPamCredentials();
    }
    /**
     * Runs a request to Auth with the platform token, renewed first when it is expired, and once
     * more when Auth rejects it as invalid.
     */
    async withPlatformToken(request, { invalidTokenIsPlatformToken = false } = {}) {
        const credential = await this.getPamCredentials();
        if (!credential?.urlAdmin)
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.UNAUTHORIZED, "No authentication platform credential registered");
        const urlAdmin = credential.urlAdmin.replace(/\/$/, "");
        const currentToken = credential.tokenPamToAdmin;
        // the expiry is only a renewal hint: Auth checks the token itself
        const decoded = currentToken && jwt.decode(currentToken);
        const expiresAt = decoded?.exp;
        if (!currentToken || (typeof expiresAt === "number" && expiresAt <= Math.floor(Date.now() / 1000) + 5)) {
            const { token } = await this.updatePamTokenInAuthPlatform(currentToken);
            return request({ ...credential, urlAdmin, tokenPamToAdmin: token });
        }
        try {
            return await request({ ...credential, urlAdmin });
        }
        catch (error) {
            if (!axios_1.default.isAxiosError(error) || error.response?.status !== constant_1.HTTP_CODES.UNAUTHORIZED)
                throw error;
            const { error: message, errorCode } = (error.response.data ?? {});
            const platformAuthFailure = errorCode === "AUTH_ERROR" && ["INVALID_TOKEN", "jwt expired", "invalid signature", "invalid token", "jwt malformed", "Invalid token: access token has expired"].includes(message);
            if (!platformAuthFailure && !(invalidTokenIsPlatformToken && message === "INVALID_TOKEN"))
                throw error;
            const { token } = await this.updatePamTokenInAuthPlatform(currentToken);
            return request({ ...credential, urlAdmin, tokenPamToAdmin: token });
        }
    }
    /**
     * Checks with Auth that a request signed "AuthPlatform <token>" comes from Auth (Auth secure-cookie
     * signs its calls to the platform: data synchronisation and login configuration).
     */
    async verifyAuthPlatformRequest(token, operation) {
        try {
            const { data } = await this.withPlatformToken((credential) => axios_1.default.post(`${credential.urlAdmin}/platforms/verifyBosRequest`, { token, operation }, { headers: { Authorization: `Bearer ${credential.tokenPamToAdmin}` }, timeout: 5_000, maxRedirects: 0 }));
            if (data?.valid !== true)
                throw new Error("Missing token verification result");
            return true;
        }
        catch (error) {
            if (axios_1.default.isAxiosError(error) && error.response?.status === constant_1.HTTP_CODES.FORBIDDEN)
                return false;
            console.warn("Could not verify Auth platform request:", axios_1.default.isAxiosError(error) ? error.response?.status || error.code : error?.message);
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_GATEWAY, "Could not verify Auth platform request");
        }
    }
    /**
     * Updates the PAM token in the authentication platform.
     * @returns A promise that resolves to the updated token data.
     * @memberof AuthentificationService
     */
    async updatePamTokenInAuthPlatform(rejectedToken) {
        if (this.platformTokenRenewal)
            return this.platformTokenRenewal;
        this.platformTokenRenewal = this._renewPamToken(rejectedToken);
        try {
            return await this.platformTokenRenewal;
        }
        finally {
            this.platformTokenRenewal = undefined;
        }
    }
    async _renewPamToken(rejectedToken) {
        const pamCredentials = await this.getPamCredentials();
        if (!pamCredentials?.urlAdmin || !pamCredentials.clientId)
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.UNAUTHORIZED, "No auth platform registered, register one and retry !");
        const { urlAdmin, clientId, tokenPamToAdmin } = pamCredentials;
        // another request already renewed it
        if (rejectedToken && tokenPamToAdmin && tokenPamToAdmin !== rejectedToken)
            return { token: tokenPamToAdmin, code: constant_1.HTTP_CODES.OK };
        const clientSecret = await this._readPlatformClientSecret(urlAdmin, clientId);
        if (!clientSecret && !tokenPamToAdmin)
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.UNAUTHORIZED, "Save the platform client secret in PAM to recover the platform token");
        const body = clientSecret ? { clientId, clientSecret } : { clientId, token: tokenPamToAdmin };
        const token = await this._requestPlatformToken(urlAdmin, body);
        await this._saveOrEditPamCredentials({ token });
        return { token, code: constant_1.HTTP_CODES.OK };
    }
    async _requestPlatformToken(url, body) {
        const usesSecret = "clientSecret" in body;
        const endpoint = `${url.replace(/\/+$/, "")}/platforms/${usesSecret ? "renewPlatformToken" : "updatePlatformToken"}`;
        const { data } = await axios_1.default.post(endpoint, body, {
            headers: { "Content-Type": "application/json" },
            timeout: 10_000,
            maxRedirects: 0,
        }).catch((error) => {
            if (!axios_1.default.isAxiosError(error))
                throw error;
            const rejected = error.response?.status === constant_1.HTTP_CODES.UNAUTHORIZED;
            throw new AuthError_1.OtherError(rejected ? constant_1.HTTP_CODES.UNAUTHORIZED : constant_1.HTTP_CODES.BAD_GATEWAY, rejected && usesSecret ? "Auth rejected the platform client credentials" :
                rejected ? "Auth refused the token renewal: save the platform client secret in PAM" :
                    "Auth platform token renewal request failed");
        });
        if (data?.error)
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_GATEWAY, data.error);
        if (typeof data?.token !== "string" || !data.token)
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_GATEWAY, "Auth did not return a replacement platform token");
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
    async _saveOrEditPamCredentials(bosCredential) {
        const context = await (0, authPlatformUtils_1.getOrCreateContext)(this.graph, constant_1.PAM_CREDENTIAL_CONTEXT_NAME, constant_1.PAM_CREDENTIAL_CONTEXT_TYPE);
        // Map the keys of bosCredential to the keys used in the graph context
        const keysUsedInGraph = {
            token: "tokenPamToAdmin",
            TokenBosAdmin: "tokenPamToAdmin",
            name: "pamName",
            id: "idPlateform",
            url: "urlAdmin",
            clientId: "clientId",
            encryptedClientSecret: "encryptedClientSecret"
        };
        for (const key in bosCredential) {
            if (bosCredential.hasOwnProperty(key)) {
                const mappedKey = keysUsedInGraph[key];
                if (mappedKey && bosCredential[key] !== undefined) {
                    const value = bosCredential[key];
                    if (typeof context.info[mappedKey] === "undefined")
                        context.info.add_attr({ [mappedKey]: value });
                    else
                        context.info[mappedKey].set(value);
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
    async disconnectPamFromAuthPlateform() {
        // send disconnect request to authAdmin platform
        await this.deletePamCredentialsFromGraph();
        await this.deleteAuthCredentialsFromGraph();
        return { removed: true };
    }
    /**
     * Deletes PAM credentials from the graph.
     * @private
     * @return {*}  {Promise<void>}
     * @memberof AuthentificationService
     */
    async deletePamCredentialsFromGraph() {
        let context = await this.graph.getContext(constant_1.PAM_CREDENTIAL_CONTEXT_NAME);
        if (context)
            return context.removeFromGraph();
    }
    /**
     * Deletes Auth Platform credentials from the graph.
     * @private
     * @return {*}  {Promise<void>}
     * @memberof AuthentificationService
     */
    async deleteAuthCredentialsFromGraph() {
        let adminContext = await this.graph.getContext(constant_1.ADMIN_CREDENTIAL_CONTEXT_NAME);
        if (adminContext)
            await adminContext.removeFromGraph();
    }
    /**
     * Creates a new token for the admin server and saves it in the graph.
     * @return {*}  {Promise<IAdminCredential>}
     * @memberof AuthentificationService
     */
    async createAuthPlatformCredentials() {
        await this.deleteAuthCredentialsFromGraph(); // Ensure no previous credentials exist
        const clientId = (0, uuid_1.v4)();
        const token = jwt.sign({ clientId, type: 'ADMIN SERVER' }, (0, pamKeys_1.derivePamKey)("jwt-signing")); // key of this install (PAM_TOKEN_SECRET), no longer a key published in the source // Generate a new token for the admin server
        return this.saveOrEditAuthCredentials({ idPlatformOfAdmin: clientId, TokenAdminToPam: token });
    }
    /**
     * Creates a new (or update if exists) the auth plateform credentials in the graph.
     * @return {*}  {Promise<IAdminCredential>}
     * @memberof AuthentificationService
     */
    async saveOrEditAuthCredentials(authCredentials) {
        const context = await (0, authPlatformUtils_1.getOrCreateContext)(this.graph, constant_1.ADMIN_CREDENTIAL_CONTEXT_NAME, constant_1.ADMIN_CREDENTIAL_CONTEXT_TYPE);
        for (const key in authCredentials) {
            if (authCredentials.hasOwnProperty(key)) {
                const value = authCredentials[key];
                if (typeof context.info[key] === "undefined")
                    context.info.add_attr({ [key]: value });
                else
                    context.info[key].set(value);
            }
        }
        return authCredentials;
    }
    /**
     * Retrieves Auth Platform credentials from the graph.
     * @returns A promise that resolves to the admin credentials, or undefined if not found.
     * @memberof AuthentificationService
     */
    async getAuthCredentials() {
        let context = await this.graph.getContext(constant_1.ADMIN_CREDENTIAL_CONTEXT_NAME);
        if (!context)
            return;
        return context.info.get();
    }
    /**
     * Sends PAM informations (profiles list, organ list) to the authentication platform.
     *
     * @param {boolean} [update=false]
     * @return {*}
     * @memberof AuthentificationService
     */
    async sendPamInfoToAuth(update = false, retried = false) {
        const pamCredential = await this.getPamCredentials();
        if (!pamCredential)
            throw new Error("No auth platform registered, register one and retry !");
        const authCredential = await this._getOrCreateAdminCredential(true); // create admin credential if not exist;
        if (!authCredential)
            throw new Error("No admin registered, register an admin and retry !");
        // the platform token travels in the body: renewed first when it has expired
        return this.withPlatformToken(async (credential) => {
            const data = await (0, authPlatformUtils_1.getRequestBody)(update, credential, authCredential);
            return axios_1.default.put(`${credential.urlAdmin}/register`, data, {
                headers: { 'Content-Type': 'application/json' },
                timeout: 15_000,
                maxRedirects: 0,
            });
        }).catch(async (err) => {
            if (err?.response?.status === constant_1.HTTP_CODES.UNAUTHORIZED && !retried) { // the token was refused: renew it once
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
    async _getOrCreateAdminCredential(createIfNotExist = false) {
        const credentials = await this.getAuthCredentials();
        if (credentials)
            return credentials;
        if (createIfNotExist)
            return this.createAuthPlatformCredentials();
    }
    _formatInfo(info) {
        const obj = { clientId: undefined, clientSecret: undefined };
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
        return (obj.clientId && obj.clientSecret ? obj : info);
    }
}
exports.AuthentificationService = AuthentificationService;
//# sourceMappingURL=authentification.service.js.map