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
exports.decryptCallbackPayload = decryptCallbackPayload;
const crypto_1 = require("crypto");
const ENCRYPTION_VERSION = "v1";
const ENCRYPTION_ALGORITHM = "aes-256-gcm";
function decodeBase64Url(value) {
    if (!/^[A-Za-z0-9_-]+$/.test(value))
        throw new Error("INVALID_CALLBACK_PAYLOAD");
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    return Buffer.from(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="), "base64");
}
/** the login result Auth (secure-cookie) posts to /callback, encrypted for this platform's clientId */
function decryptCallbackPayload(payload, clientId) {
    if (typeof payload !== "string" || typeof clientId !== "string" || clientId.trim().length === 0) {
        throw new Error("INVALID_CALLBACK_PAYLOAD");
    }
    const parts = payload.split(".");
    if (parts.length !== 4 || parts[0] !== ENCRYPTION_VERSION)
        throw new Error("INVALID_CALLBACK_PAYLOAD");
    try {
        const key = (0, crypto_1.createHash)("sha256").update(clientId, "utf8").digest();
        const decipher = (0, crypto_1.createDecipheriv)(ENCRYPTION_ALGORITHM, key, decodeBase64Url(parts[1]));
        decipher.setAuthTag(decodeBase64Url(parts[2]));
        const plaintext = Buffer.concat([decipher.update(decodeBase64Url(parts[3])), decipher.final()]).toString("utf8");
        const data = JSON.parse(plaintext);
        if (!data || typeof data !== "object" || Array.isArray(data))
            throw new Error("INVALID_CALLBACK_PAYLOAD");
        return data;
    }
    catch (error) {
        throw new Error("INVALID_CALLBACK_PAYLOAD");
    }
}
//# sourceMappingURL=callbackPayload.js.map