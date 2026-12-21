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

import * as express from "express";
import { AuthentificationService, UserListService } from "../../services";
import { HTTP_CODES } from "../../constant";
import { AUTH_CALLBACK_PATHS, isAllowedBrowserOrigin, setSessionCookie } from "../../security/session";
import { decryptCallbackPayload } from "../../security/callbackPayload";

/**
 * Login with Auth secure-cookie: Auth puts the session token in an httpOnly cookie and sends the
 * browser back to the portal (clientUrl), after asking this API the cookie name and whether the
 * portal is allowed (GET /api/v1/get_bos_cookie_name).
 */
export async function useLoginProxy(app: express.Application) {

    // GET /login?clientUrl=<portal origin>: the Auth login page of this platform
    app.get('/login', async (req: express.Request, res: express.Response) => {
        try {
            const clientUrl = typeof req.query.clientUrl === "string" ? req.query.clientUrl.trim().replace(/\/$/, "") : "";
            if (!clientUrl || !isAllowedBrowserOrigin(clientUrl)) {
                return res.status(HTTP_CODES.BAD_REQUEST).send({ status: HTTP_CODES.BAD_REQUEST, message: "Invalid or unauthorized client URL (see CORS_ALLOWED_ORIGINS)" });
            }

            const authPlatformInfo = await AuthentificationService.getInstance().getPamCredentials();

            if (authPlatformInfo) {
                const server_url = authPlatformInfo.urlAdmin;
                const client_id = authPlatformInfo.clientId;

                if (!server_url || !client_id) {
                    return res.status(HTTP_CODES.BAD_REQUEST).send({ status: HTTP_CODES.BAD_REQUEST, message: "Invalid auth server details" });
                }

                const endpoint = `${server_url.replace(/\/$/, "")}/login/${encodeURIComponent(client_id)}?clientUrl=${encodeURIComponent(clientUrl)}`;
                return res.redirect(HTTP_CODES.REDIRECT, endpoint);
            }

            // no Auth platform registered: the portal's admin login page
            const adminQuery = new URLSearchParams({
                error: "NO_AUTH_CLIENT_REGISTERED",
                message: "No authentication platform is registered on this server. Use /admin to connect as admin.",
            });
            return res.redirect(HTTP_CODES.REDIRECT, `${clientUrl}/admin?${adminQuery.toString()}`);

        } catch (error) {
            console.error(error.message);
            res.status(HTTP_CODES.INTERNAL_ERROR).send({ status: HTTP_CODES.INTERNAL_ERROR, message: error.message });
        }
    });

    // login result posted by Auth, encrypted for this platform: opens the session cookie
    app.post(AUTH_CALLBACK_PATHS, async (req: express.Request, res: express.Response) => {
        try {
            const authPlatformInfo = await AuthentificationService.getInstance().getPamCredentials();
            const clientId = authPlatformInfo?.clientId;
            if (!clientId) return res.status(HTTP_CODES.BAD_REQUEST).send({ status: HTTP_CODES.BAD_REQUEST, message: "Invalid auth server details" });

            const data = decryptCallbackPayload(req.body.data, clientId);
            const formatData = await UserListService.getInstance().getUserDataFormatted(data, null, true);

            const vue_client_uri = data.vueClientUrl;
            if (typeof vue_client_uri !== "string" || !isAllowedBrowserOrigin(vue_client_uri)) {
                return res.status(HTTP_CODES.BAD_REQUEST).send({ status: HTTP_CODES.BAD_REQUEST, message: "Invalid Vue client URL" });
            }
            setSessionCookie(req, res, formatData.token, formatData.expieredToken);

            return res.redirect(`${vue_client_uri.replace(/\/$/, "")}/login`);
        } catch (error) {
            console.error(error.message);
            const invalidPayload = error?.message === "INVALID_CALLBACK_PAYLOAD";
            const status = invalidPayload ? HTTP_CODES.BAD_REQUEST : HTTP_CODES.INTERNAL_ERROR;
            res.status(status).send({ status, message: invalidPayload ? "Invalid callback payload" : error.message });
        }
    });

    // token references (?ref=) belonged to the login without cookie session
    app.get("/getTokenByRef/:ref", (req: express.Request, res: express.Response) => {
        return res.status(HTTP_CODES.GONE).send({ status: HTTP_CODES.GONE, message: "Token references are no longer supported" });
    });
}
