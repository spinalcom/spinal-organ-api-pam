/**
 * The platform client secret (given by Auth with the clientId) is stored encrypted in the graph,
 * bound to the Auth URL and clientId it belongs to: this API renews its platform token with it.
 */
export declare function encryptPlatformClientSecret(secret: string, url: string, clientId: string): string;
export declare function decryptPlatformClientSecret(encrypted: string, url: string, clientId: string): string;
