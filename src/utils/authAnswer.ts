import axios from "axios";
import { HTTP_CODES, SECURITY_MESSAGES } from "../constant";
import { OtherError } from "../security/AuthError";
import { logRequestError } from "./logRequestError";

export const AUTH_TIMEOUT = 30 * 1000;

const GATEWAY_ERRORS = [502, 503, 504]; // given by a server in front of Auth, not by Auth

/** throws if a request to Auth failed because Auth does not answer: that says nothing about the token or the secret */
export function throwIfAuthDoesNotAnswer(error: any): void {
    if (!axios.isAxiosError(error)) return;
    if (error.response && !GATEWAY_ERRORS.includes(error.response.status)) return;

    logRequestError("Auth does not answer", error);
    throw new OtherError(HTTP_CODES.BAD_GATEWAY, SECURITY_MESSAGES.AUTH_NO_ANSWER);
}
