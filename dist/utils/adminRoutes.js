"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.portofolioRouteInfo = portofolioRouteInfo;
const swagger = __importStar(require("../swagger/swagger.json"));
const apiRoute_1 = require("./apiRoute");
// The routes of this API that do not ask for the administrator (checkIfItIsAdmin). All the others do:
// ticking them in the profile of an application gives nothing. Add here a new route open to the others.
const NOT_RESERVED = [
    "GET /api/v1/pam/get_portofolio_api_route/{id}",
    "GET /api/v1/pam/get_bos_api_route/{id}",
    "GET /api/v1/pam/app_profile/get_authorized_portofolio/{profileId}",
    "GET /api/v1/pam/app_profile/get_authorized_portofolio_apis/{profileId}/{portofolioId}",
    "GET /api/v1/pam/app_profile/get_authorized_bos/{profileId}/{portofolioId}",
    "GET /api/v1/pam/app_profile/get_authorized_bos_apis/{profileId}/{portofolioId}/{bosId}",
    "GET /api/v1/pam/get_portofolio_app/{appId}",
    "GET /api/v1/pam/get_building_app/{appId}",
    "POST /api/v1/pam/add_app_to_favoris/{portofolioId}",
    "POST /api/v1/pam/add_app_to_favoris/{portofolioId}/{bosId}",
    "POST /api/v1/pam/remove_app_from_favoris/{portofolioId}",
    "POST /api/v1/pam/remove_app_from_favoris/{portofolioId}/{bosId}",
    "GET /api/v1/pam/get_favorite_apps/{portofolioId}",
    "GET /api/v1/pam/get_favorite_apps/{portofolioId}/{bosId}",
    "POST /api/v1/pam/session/login",
    "GET /api/v1/pam/session",
    "POST /api/v1/pam/session/logout",
    "POST /api/v1/pam/auth",
    "POST /api/v1/pam/consume/code",
    "PUT /api/v1/pam/update_data",
    "GET /api/v1/pam/get_bos_cookie_name",
    "PUT /api/v1/update_data",
    "GET /api/v1/get_bos_cookie_name",
    "POST /api/v1/pam/get_building/{id}",
    "GET /api/v1/pam/get_building/{id}",
    "GET /api/v1/pam/get_app_from_building/{buildingId}/{appId}",
    "GET /api/v1/pam/get_apiRoute_from_building/{buildingId}/{apiId}",
    "POST /api/v1/pam/generate_url_to_bos/{buildingId}",
    "GET /api/v1/pam/get_portofolio/{id}",
    "GET /api/v1/pam/get_building_from_portofolio/{portofolioId}/{buildingId}",
    "GET /api/v1/pam/get_app_from_portofolio/{portofolioId}/{applicationId}",
    "GET /api/v1/pam/user_profile/get_profile/{id}",
    "GET /api/v1/pam/user_profile/get_authorized_portofolio/{profileId}",
    "GET /api/v1/pam/user_profile/get_authorized_portofolio_apps/{profileId}/{portofolioId}",
    "GET /api/v1/pam/user_profile/get_authorized_bos/{profileId}/{portofolioId}",
    "GET /api/v1/pam/user_profile/get_authorized_bos_apps/{profileId}/{portofolioId}/{bosId}",
];
const notReserved = new Set(NOT_RESERVED.map((route) => {
    const [method, path] = route.split(" ");
    return (0, apiRoute_1.routeKey)(method, path);
}));
const adminRoutes = new Set(Object.entries(swagger.paths)
    .flatMap(([path, methods]) => Object.keys(methods).map((method) => (0, apiRoute_1.routeKey)(method, path)))
    .filter((key) => !notReserved.has(key)));
/** a portfolio API route, with "adminOnly": whether PAM keeps it for the administrator */
function portofolioRouteInfo(node) {
    const info = node.info.get();
    return { ...info, adminOnly: adminRoutes.has((0, apiRoute_1.routeKey)(info.method, info.route)) };
}
//# sourceMappingURL=adminRoutes.js.map