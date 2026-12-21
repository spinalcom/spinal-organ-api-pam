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

import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
import { HTTP_CODES } from "../constant";
import { OtherError } from "./AuthError";
import { derivePamKey } from "./pamKeys";

/**
 * The platform client secret (given by Auth with the clientId) is stored encrypted in the graph,
 * bound to the Auth URL and clientId it belongs to: this API renews its platform token with it.
 */
export function encryptPlatformClientSecret(secret: string, url: string, clientId: string): string {
	const iv = randomBytes(12);
	const cipher = createCipheriv("aes-256-gcm", derivePamKey("platform-client-secret"), iv);
	cipher.setAAD(Buffer.from(JSON.stringify([url, clientId])));
	const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
	return `v1.${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${ciphertext.toString("base64url")}`;
}

export function decryptPlatformClientSecret(encrypted: string, url: string, clientId: string): string {
	const [version, iv, tag, ciphertext, ...extra] = encrypted.split(".");
	if (version !== "v1" || !iv || !tag || !ciphertext || extra.length) {
		throw new OtherError(HTTP_CODES.INTERNAL_ERROR, "Invalid stored platform client secret");
	}
	try {
		const decipher = createDecipheriv("aes-256-gcm", derivePamKey("platform-client-secret"), Buffer.from(iv, "base64url"));
		decipher.setAAD(Buffer.from(JSON.stringify([url, clientId])));
		decipher.setAuthTag(Buffer.from(tag, "base64url"));
		return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
	} catch (error) {
		throw new OtherError(HTTP_CODES.INTERNAL_ERROR, "Unable to decrypt the stored platform client secret: save it again (PAM_TOKEN_SECRET changed?)");
	}
}
