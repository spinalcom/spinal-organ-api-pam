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

/**
 * Browser session of the cookie-session version of Auth (secure-cookie): the session token
 * travels in an httpOnly cookie, set by Auth after a login or by this API (/session/login),
 * and never reaches the browser's JavaScript.
 */

const COOKIE_NAME_PATTERN = /^[A-Za-z0-9_-]+$/;

/**
 * Name of the session cookie: Auth asks for it (GET /api/v1/get_bos_cookie_name); the portal must
 * use the same. Read when used, not when this module loads: .env is loaded after the imports.
 */
export function getAuthCookieName(): string {
	const name = process.env.AUTH_COOKIE_NAME?.trim() || "token";
	if (!COOKIE_NAME_PATTERN.test(name)) throw new Error("INVALID_AUTH_COOKIE_NAME");
	return name;
}
/** session cookie of the Swagger documentation (see docsAuth) */
export const DOCS_AUTH_COOKIE_NAME = "pam_docs_token";
const LEGACY_PROFILE_COOKIE_NAME = "profileId";
const DEFAULT_SESSION_MS = 24 * 60 * 60 * 1000;

/** routes Auth posts to from another site: no Origin check, no CORS */
export const AUTH_CALLBACK_PATHS = ["/callback", "/api/v1/callback", "/api/v1/pam/callback"];
const SESSION_LOGIN_PATHS = ["/api/v1/pam/session/login"];

function forwardedProtocol(req: express.Request): string {
	const value = req.headers["x-forwarded-proto"];
	return (Array.isArray(value) ? value[0] : value)?.split(",")[0].trim() || req.protocol;
}

function cookieOptions(req: express.Request, expiresAt?: number): express.CookieOptions {
	const configuredSameSite = String(process.env.AUTH_COOKIE_SAME_SITE || "lax").toLowerCase();
	const sameSite = (["lax", "strict", "none"].includes(configuredSameSite) ? configuredSameSite : "lax") as "lax" | "strict" | "none";
	const secure = process.env.AUTH_COOKIE_SECURE === "true" || forwardedProtocol(req) === "https" || sameSite === "none";
	// expiresAt: seconds (JWT exp) or milliseconds
	const expiresAtMs = expiresAt && expiresAt < 10_000_000_000 ? expiresAt * 1000 : expiresAt;
	const remainingMs = expiresAtMs ? expiresAtMs - Date.now() : DEFAULT_SESSION_MS;

	return {
		httpOnly: true,
		secure,
		sameSite,
		path: "/",
		maxAge: remainingMs > 0 ? remainingMs : DEFAULT_SESSION_MS,
		...(process.env.AUTH_COOKIE_DOMAIN ? { domain: process.env.AUTH_COOKIE_DOMAIN } : {}),
	};
}

/** every value sent under this name, oldest first (the browser orders same-path cookies by creation) */
export function readCookies(req: { headers: { cookie?: string } }, name: string): string[] {
	const values: string[] = [];
	for (const part of String(req.headers.cookie || "").split(";")) {
		const index = part.indexOf("=");
		if (index === -1 || part.slice(0, index).trim() !== name) continue;
		try {
			values.push(decodeURIComponent(part.slice(index + 1).trim()));
		} catch (_error) {
			// a malformed value is ignored
		}
	}
	return values;
}

/**
 * The newest value of the cookie. The same name can be sent twice, after AUTH_COOKIE_DOMAIN
 * changed: the cookie of the former setting (oldest, sent first) must not hide the current one.
 */
export function readCookie(req: { headers: { cookie?: string } }, name: string): string | undefined {
	const values = readCookies(req, name);
	return values[values.length - 1];
}

export function getSessionToken(req: { headers: { cookie?: string } }): string | undefined {
	return readCookie(req, getAuthCookieName());
}

export function getBrowserAuthToken(req: { headers: { cookie?: string } }): string | undefined {
	return getSessionToken(req) || readCookie(req, DOCS_AUTH_COOKIE_NAME);
}

/** with AUTH_COOKIE_DOMAIN, the cookie left without domain by a former setting is removed */
function clearHostOnlySessionCookie(req: express.Request, res: express.Response): void {
	const options = cookieOptions(req);
	if (!options.domain) return;
	res.clearCookie(getAuthCookieName(), { path: options.path, httpOnly: true, secure: options.secure, sameSite: options.sameSite });
}

export function setSessionCookie(req: express.Request, res: express.Response, token: string, expiresAt?: number): void {
	clearHostOnlySessionCookie(req, res);
	res.cookie(getAuthCookieName(), token, cookieOptions(req, expiresAt));
	// the profile is always derived server-side from the validated token
	res.clearCookie(LEGACY_PROFILE_COOKIE_NAME, { path: "/" });
}

export function clearSessionCookie(req: express.Request, res: express.Response): void {
	const options = cookieOptions(req);
	res.clearCookie(getAuthCookieName(), {
		path: options.path,
		domain: options.domain,
		httpOnly: true,
		secure: options.secure,
		sameSite: options.sameSite,
	});
	clearHostOnlySessionCookie(req, res);
	res.clearCookie(LEGACY_PROFILE_COOKIE_NAME, { path: "/" });
}

/** a session cookie sent twice (former and current AUTH_COOKIE_DOMAIN): the former one is removed */
export function removeDuplicateSessionCookie(req: express.Request, res: express.Response, next: express.NextFunction): void {
	if (readCookies(req, getAuthCookieName()).length > 1) clearHostOnlySessionCookie(req, res);
	next();
}

/** origins of the portals allowed to use the session (CORS_ALLOWED_ORIGINS, comma-separated) */
export function allowedBrowserOrigins(): string[] {
	return String(process.env.CORS_ALLOWED_ORIGINS || "")
		.split(",")
		.map((origin) => origin.trim().replace(/\/$/, ""))
		.filter(Boolean);
}

export function isAllowedBrowserOrigin(origin: string | undefined): boolean {
	if (!origin) return false;
	return allowedBrowserOrigins().includes(origin.replace(/\/$/, ""));
}

function isSameRequestOrigin(req: express.Request, origin: string): boolean {
	try {
		const parsed = new URL(origin);
		return parsed.host === req.get("host") && parsed.protocol.replace(":", "") === forwardedProtocol(req);
	} catch (_error) {
		return false;
	}
}

/**
 * CSRF protection of the cookie session: a request that writes with the session cookie must come
 * from an allowed portal (or this API's own origin, e.g. Swagger). Requests with an Authorization
 * header do not use the cookie and are not concerned.
 */
export function sessionCsrfProtection(req: express.Request, res: express.Response, next: express.NextFunction): void {
	const isSessionLogin = SESSION_LOGIN_PATHS.includes(req.path);
	if (AUTH_CALLBACK_PATHS.includes(req.path) || ["GET", "HEAD", "OPTIONS"].includes(req.method) || (!isSessionLogin && !getBrowserAuthToken(req)) || req.headers.authorization) return next();

	const origin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
	if (!origin || (!isAllowedBrowserOrigin(origin) && !isSameRequestOrigin(req, origin))) {
		res.status(403).json({ message: "Untrusted request origin" });
		return;
	}

	next();
}
