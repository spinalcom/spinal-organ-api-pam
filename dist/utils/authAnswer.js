"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AUTH_TIMEOUT = void 0;
exports.throwIfAuthDoesNotAnswer = throwIfAuthDoesNotAnswer;
const axios_1 = __importDefault(require("axios"));
const constant_1 = require("../constant");
const AuthError_1 = require("../security/AuthError");
const logRequestError_1 = require("./logRequestError");
exports.AUTH_TIMEOUT = 30 * 1000;
const GATEWAY_ERRORS = [502, 503, 504]; // given by a server in front of Auth, not by Auth
/** throws if a request to Auth failed because Auth does not answer: that says nothing about the token or the secret */
function throwIfAuthDoesNotAnswer(error) {
    if (!axios_1.default.isAxiosError(error))
        return;
    if (error.response && !GATEWAY_ERRORS.includes(error.response.status))
        return;
    (0, logRequestError_1.logRequestError)("Auth does not answer", error);
    throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_GATEWAY, constant_1.SECURITY_MESSAGES.AUTH_NO_ANSWER);
}
//# sourceMappingURL=authAnswer.js.map