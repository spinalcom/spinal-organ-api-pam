import { IAdminCredential, IAppCredential, IApplicationToken, IBuilding, IOAuth2Credential, IPamCredential, IUserCredential, IUserToken } from "../interfaces";
import { SpinalGraph } from "spinal-env-viewer-graph-service";
export declare class AuthentificationService {
    private static instance;
    authPlatformIsConnected: boolean;
    private platformTokenRenewal?;
    graph: SpinalGraph;
    private constructor();
    static getInstance(): AuthentificationService;
    init(graph: SpinalGraph): Promise<void>;
    createRedirectLinkToBosConfig(buildIngInfo: IBuilding, token: string): Promise<string>;
    consumeCodeUnique(code: string): Promise<any>;
    authenticate(info: IUserCredential | IAppCredential | IOAuth2Credential): Promise<{
        code: number;
        data: string | IApplicationToken | IUserToken;
    }>;
    /**
     * Registers the PAM platform in the authentication platform.
     *
     * @param authApiUrl - The URL of the authentication API.
     * @param clientId - The PAM client ID for authentication.
     * @param clientSecret - The PAM client secret for authentication.
     * @returns A promise that resolves to the saved PAM credential.
     * @throws Error if any of the parameters are invalid or registration fails.
     */
    registerPamInAuthPlatform(authApiUrl: string, clientId: string, clientSecret: string): Promise<IPamCredential>;
    /**
 * Retrieves PAM authorization credentials from the graph.
 * @description authorization credentials are used to authenticate the PAM platform in the authAdmin platform.
 * @return {*}  {Promise<IPamCredential>}
 * @memberof AuthentificationService
 */
    getPamCredentials(): Promise<IPamCredential>;
    private _publicPamCredential;
    private _encryptClientSecret;
    private _readPlatformClientSecret;
    /**
     * Saves (or replaces) the platform client secret of the registered Auth platform, after checking
     * it against Auth: for a PAM registered before this version, or after a secret rotation in Auth.
     */
    savePlatformClientSecret(clientSecret: string): Promise<IPamCredential>;
    /**
     * Runs a request to Auth with the platform token, renewed first when it is expired, and once
     * more when Auth rejects it as invalid.
     */
    withPlatformToken<T>(request: (credential: IPamCredential & {
        urlAdmin: string;
    }) => Promise<T>, { invalidTokenIsPlatformToken }?: {
        invalidTokenIsPlatformToken?: boolean;
    }): Promise<T>;
    /**
     * Checks with Auth that a request signed "AuthPlatform <token>" comes from Auth (Auth secure-cookie
     * signs its calls to the platform: data synchronisation and login configuration).
     */
    verifyAuthPlatformRequest(token: string, operation: "sync" | "login-config"): Promise<boolean>;
    /**
     * Updates the PAM token in the authentication platform.
     * @returns A promise that resolves to the updated token data.
     * @memberof AuthentificationService
     */
    updatePamTokenInAuthPlatform(rejectedToken?: string): Promise<{
        token: string;
        code: number;
    }>;
    private _renewPamToken;
    private _requestPlatformToken;
    /**
     * Saves or edits PAM credentials in the graph.
     *
     * @private
     * @param {*} bosCredential
     * @return {*}  {Promise<IPamCredential>}
     * @memberof AuthentificationService
     */
    private _saveOrEditPamCredentials;
    /**
     * Disconnects the PAM platform from the authentication platform.
     * @returns A promise that resolves to an object indicating whether the disconnection was successful.
     * @memberof AuthentificationService
     */
    disconnectPamFromAuthPlateform(): Promise<{
        removed: boolean;
    }>;
    /**
     * Deletes PAM credentials from the graph.
     * @private
     * @return {*}  {Promise<void>}
     * @memberof AuthentificationService
     */
    private deletePamCredentialsFromGraph;
    /**
     * Deletes Auth Platform credentials from the graph.
     * @private
     * @return {*}  {Promise<void>}
     * @memberof AuthentificationService
     */
    private deleteAuthCredentialsFromGraph;
    /**
     * Creates a new token for the admin server and saves it in the graph.
     * @return {*}  {Promise<IAdminCredential>}
     * @memberof AuthentificationService
     */
    createAuthPlatformCredentials(): Promise<IAdminCredential>;
    /**
     * Creates a new (or update if exists) the auth plateform credentials in the graph.
     * @return {*}  {Promise<IAdminCredential>}
     * @memberof AuthentificationService
     */
    saveOrEditAuthCredentials(authCredentials: IAdminCredential): Promise<IAdminCredential>;
    /**
     * Retrieves Auth Platform credentials from the graph.
     * @returns A promise that resolves to the admin credentials, or undefined if not found.
     * @memberof AuthentificationService
     */
    getAuthCredentials(): Promise<IAdminCredential>;
    /**
     * Sends PAM informations (profiles list, organ list) to the authentication platform.
     *
     * @param {boolean} [update=false]
     * @return {*}
     * @memberof AuthentificationService
     */
    sendPamInfoToAuth(update?: boolean, retried?: boolean): any;
    /**
     * Retrieves or creates admin credentials.
     * @private
     * @param {boolean} [createIfNotExist=false]
     * @return {*}  {Promise<IAdminCredential>}
     * @memberof AuthentificationService
     */
    private _getOrCreateAdminCredential;
    private _formatInfo;
}
