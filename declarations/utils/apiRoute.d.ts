/** identifies a route whatever the names of its parameters: "GET /a/{id}", "get /a/:key/" and "GET /a/{x}?y" are the same */
export declare function routeKey(method: string, route: string): string;
