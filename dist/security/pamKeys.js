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
exports.readPamKey = readPamKey;
exports.derivePamKey = derivePamKey;
exports.provisionPamTokenSecret = provisionPamTokenSecret;
const crypto_1 = require("crypto");
const promises_1 = require("fs/promises");
const dotenv_1 = require("dotenv");
const constant_1 = require("../constant");
const AuthError_1 = require("./AuthError");
/**
 * PAM_TOKEN_SECRET: root key of this API (32 bytes, base64), kept in .env and never in the graph.
 * It signs the tokens this API issues and encrypts the platform client secret stored in the graph.
 */
function readPamKey(name = "PAM_TOKEN_SECRET") {
    const encoded = process.env[name];
    if (!encoded || !/^[A-Za-z0-9+/]{43}=$/.test(encoded)) {
        throw new AuthError_1.OtherError(constant_1.HTTP_CODES.INTERNAL_ERROR, `${name} must contain a 32-byte base64 key`);
    }
    return Buffer.from(encoded, "base64");
}
function derivePamKey(purpose) {
    return Buffer.from((0, crypto_1.hkdfSync)("sha256", readPamKey(), "", `pam/${purpose}/v1`, 32));
}
/**
 * Writes a new PAM_TOKEN_SECRET into .env when there is none. A lock directory keeps two
 * processes from generating two different keys.
 */
async function provisionPamTokenSecret(envPath) {
    if (process.env.PAM_TOKEN_SECRET) {
        readPamKey();
        return;
    }
    const lock = `${envPath}.pam-key-lock`;
    const pending = `${lock}/env`;
    try {
        await (0, promises_1.mkdir)(lock, { mode: 0o700 });
    }
    catch (error) {
        if (error.code === "EEXIST")
            throw new Error(`PAM key provisioning is locked: remove ${lock} if no other process is starting`);
        throw error;
    }
    try {
        let contents;
        try {
            contents = await (0, promises_1.readFile)(envPath, "utf8");
        }
        catch (error) {
            if (error.code !== "ENOENT")
                throw error;
            contents = "";
        }
        const existing = (0, dotenv_1.parse)(contents).PAM_TOKEN_SECRET;
        if (existing) {
            process.env.PAM_TOKEN_SECRET = existing;
            readPamKey();
            return;
        }
        const key = (0, crypto_1.randomBytes)(32).toString("base64");
        const separator = contents && !contents.endsWith("\n") ? "\n" : "";
        await (0, promises_1.writeFile)(pending, `${contents}${separator}\n# root key of this API (generated): keep it with the graph, never share it\nPAM_TOKEN_SECRET=${key}\n`, { flag: "wx", mode: 0o600 });
        await (0, promises_1.rename)(pending, envPath);
        process.env.PAM_TOKEN_SECRET = key;
        console.log(`PAM_TOKEN_SECRET generated in ${envPath}`);
    }
    finally {
        try {
            await (0, promises_1.unlink)(pending);
        }
        catch (error) {
            if (error.code !== "ENOENT")
                throw error;
        }
        finally {
            await (0, promises_1.rmdir)(lock);
        }
    }
}
//# sourceMappingURL=pamKeys.js.map