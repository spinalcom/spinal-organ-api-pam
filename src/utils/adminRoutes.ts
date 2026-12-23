import { SpinalNode } from "spinal-env-viewer-graph-service";
import * as swagger from "../swagger/swagger.json";
import { routeKey } from "./apiRoute";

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
    return routeKey(method, path);
}));

const adminRoutes = new Set(
    Object.entries(swagger.paths)
        .flatMap(([path, methods]) => Object.keys(methods).map((method) => routeKey(method, path)))
        .filter((key) => !notReserved.has(key))
);

/** a portfolio API route, with "adminOnly": whether PAM keeps it for the administrator */
export function portofolioRouteInfo(node: SpinalNode): any {
    const info: any = node.info.get();
    return { ...info, adminOnly: adminRoutes.has(routeKey(info.method, info.route)) };
}
