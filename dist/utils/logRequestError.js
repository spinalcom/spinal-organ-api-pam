"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logRequestError = logRequestError;
/** logs a failed request without its content: axios errors hold the secrets and the tokens that were sent */
function logRequestError(what, error) {
    console.error(`${what}:`, error?.response?.status || error?.code || error?.message);
}
//# sourceMappingURL=logRequestError.js.map