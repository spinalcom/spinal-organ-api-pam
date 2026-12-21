/**
 * PAM_TOKEN_SECRET: root key of this API (32 bytes, base64), kept in .env and never in the graph.
 * It signs the tokens this API issues and encrypts the platform client secret stored in the graph.
 */
export declare function readPamKey(name?: "PAM_TOKEN_SECRET"): Buffer;
export declare function derivePamKey(purpose: "jwt-signing" | "platform-client-secret"): Buffer;
/**
 * Writes a new PAM_TOKEN_SECRET into .env when there is none. A lock directory keeps two
 * processes from generating two different keys.
 */
export declare function provisionPamTokenSecret(envPath: string): Promise<void>;
