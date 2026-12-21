"use strict";
/*
 * Copyright 2026 SpinalCom - www.spinalcom.com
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.useLoginProxy = useLoginProxy;
const services_1 = require("../../services");
const constant_1 = require("../../constant");
const session_1 = require("../../security/session");
const callbackPayload_1 = require("../../security/callbackPayload");
/**
 * Login with Auth secure-cookie: Auth puts the session token in an httpOnly cookie and sends the
 * browser back to the portal (clientUrl), after asking this API the cookie name and whether the
 * portal is allowed (GET /api/v1/get_bos_cookie_name).
 */
async function useLoginProxy(app) {
    // GET /login?clientUrl=<portal origin>: the Auth login page of this platform
    app.get('/login', async (req, res) => {
        try {
            const clientUrl = typeof req.query.clientUrl === "string" ? req.query.clientUrl.trim().replace(/\/$/, "") : "";
            if (!clientUrl || !(0, session_1.isAllowedBrowserOrigin)(clientUrl)) {
                return res.status(constant_1.HTTP_CODES.BAD_REQUEST).send({ status: constant_1.HTTP_CODES.BAD_REQUEST, message: "Invalid or unauthorized client URL (see CORS_ALLOWED_ORIGINS)" });
            }
            const authPlatformInfo = await services_1.AuthentificationService.getInstance().getPamCredentials();
            if (authPlatformInfo) {
                const server_url = authPlatformInfo.urlAdmin;
                const client_id = authPlatformInfo.clientId;
                if (!server_url || !client_id) {
                    return res.status(constant_1.HTTP_CODES.BAD_REQUEST).send({ status: constant_1.HTTP_CODES.BAD_REQUEST, message: "Invalid auth server details" });
                }
                const endpoint = `${server_url.replace(/\/$/, "")}/login/${encodeURIComponent(client_id)}?clientUrl=${encodeURIComponent(clientUrl)}`;
                return res.redirect(constant_1.HTTP_CODES.REDIRECT, endpoint);
            }
            // no Auth platform registered: the portal's admin login page
            const adminQuery = new URLSearchParams({
                error: "NO_AUTH_CLIENT_REGISTERED",
                message: "No authentication platform is registered on this server. Use /admin to connect as admin.",
            });
            return res.redirect(constant_1.HTTP_CODES.REDIRECT, `${clientUrl}/admin?${adminQuery.toString()}`);
        }
        catch (error) {
            console.error(error.message);
            res.status(constant_1.HTTP_CODES.INTERNAL_ERROR).send({ status: constant_1.HTTP_CODES.INTERNAL_ERROR, message: error.message });
        }
    });
    // login result posted by Auth, encrypted for this platform: opens the session cookie
    app.post(session_1.AUTH_CALLBACK_PATHS, async (req, res) => {
        try {
            const authPlatformInfo = await services_1.AuthentificationService.getInstance().getPamCredentials();
            const clientId = authPlatformInfo?.clientId;
            if (!clientId)
                return res.status(constant_1.HTTP_CODES.BAD_REQUEST).send({ status: constant_1.HTTP_CODES.BAD_REQUEST, message: "Invalid auth server details" });
            const data = (0, callbackPayload_1.decryptCallbackPayload)(req.body.data, clientId);
            const formatData = await services_1.UserListService.getInstance().getUserDataFormatted(data, null, true);
            const vue_client_uri = data.vueClientUrl;
            if (typeof vue_client_uri !== "string" || !(0, session_1.isAllowedBrowserOrigin)(vue_client_uri)) {
                return res.status(constant_1.HTTP_CODES.BAD_REQUEST).send({ status: constant_1.HTTP_CODES.BAD_REQUEST, message: "Invalid Vue client URL" });
            }
            (0, session_1.setSessionCookie)(req, res, formatData.token, formatData.expieredToken);
            return res.redirect(`${vue_client_uri.replace(/\/$/, "")}/login`);
        }
        catch (error) {
            console.error(error.message);
            const invalidPayload = error?.message === "INVALID_CALLBACK_PAYLOAD";
            const status = invalidPayload ? constant_1.HTTP_CODES.BAD_REQUEST : constant_1.HTTP_CODES.INTERNAL_ERROR;
            res.status(status).send({ status, message: invalidPayload ? "Invalid callback payload" : error.message });
        }
    });
    // token references (?ref=) belonged to the login without cookie session
    app.get("/getTokenByRef/:ref", (req, res) => {
        return res.status(constant_1.HTTP_CODES.GONE).send({ status: constant_1.HTTP_CODES.GONE, message: "Token references are no longer supported" });
    });
}
//# sourceMappingURL=index.js.map