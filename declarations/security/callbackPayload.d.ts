/** the login result Auth (secure-cookie) posts to /callback, encrypted for this platform's clientId */
export declare function decryptCallbackPayload(payload: unknown, clientId: string): {
    [key: string]: any;
};
