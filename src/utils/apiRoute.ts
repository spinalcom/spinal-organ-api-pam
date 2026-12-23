/** identifies a route whatever the names of its parameters: "GET /a/{id}", "get /a/:key/" and "GET /a/{x}?y" are the same */
export function routeKey(method: string, route: string): string {
    const path = `/${(route || "").split("?")[0]}`.replace(/\{[^/]*?\}|:[^/]+/g, "{}").replace(/\/+/g, "/").replace(/(.)\/$/, "$1");
    return `${(method || "").toUpperCase()} ${path.toLowerCase()}`;
}
