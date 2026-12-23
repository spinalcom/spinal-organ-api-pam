/** logs a failed request without its content: axios errors hold the secrets and the tokens that were sent */
export function logRequestError(what: string, error: any): void {
    console.error(`${what}:`, error?.response?.status || error?.code || error?.message);
}
