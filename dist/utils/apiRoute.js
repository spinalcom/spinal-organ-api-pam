"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routeKey = routeKey;
/** identifies a route whatever the names of its parameters: "GET /a/{id}", "get /a/:key/" and "GET /a/{x}?y" are the same */
function routeKey(method, route) {
    const path = `/${(route || "").split("?")[0]}`.replace(/\{[^/]*?\}|:[^/]+/g, "{}").replace(/\/+/g, "/").replace(/(.)\/$/, "$1");
    return `${(method || "").toUpperCase()} ${path.toLowerCase()}`;
}
//# sourceMappingURL=apiRoute.js.map