"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.publicBuildingInfo = publicBuildingInfo;
exports.createBuildingNode = createBuildingNode;
exports.formatBuildingNode = formatBuildingNode;
exports.getBuildingDetail = getBuildingDetail;
exports.getBuildingDetailsByAPI = getBuildingDetailsByAPI;
exports.formatBuildingStructure = formatBuildingStructure;
exports.pickBuildingFields = pickBuildingFields;
exports.parseHttpUrl = parseHttpUrl;
exports.isSameUrl = isSameUrl;
exports.assertHttpUrl = assertHttpUrl;
exports.isUrlOfApi = isUrlOfApi;
exports.assertNotUsed = assertNotUsed;
exports.assertBuildingInfo = assertBuildingInfo;
exports.toBuildingConnection = toBuildingConnection;
const axios_1 = __importDefault(require("axios"));
const constant_1 = require("../constant");
const AuthError_1 = require("../security/AuthError");
const buildingReader_service_1 = require("../services/buildingReader.service");
const spinal_env_viewer_graph_service_1 = require("spinal-env-viewer-graph-service");
const BUILDING_API_TIMEOUT = 10000; // a building that does not answer must not hold the request
/**
 * The information of a building without the secrets PAM uses to call its API:
 * they never leave PAM, not even for the administrators.
 */
function publicBuildingInfo(buildingInfo) {
    // detail: copy of the live values that older versions stored at creation, never updated
    const { tokenToUse, clientSecret, detail, ...publicInfo } = buildingInfo;
    return publicInfo;
}
async function createBuildingNode(buildingInfo) {
    const { authPlatformId, location } = buildingInfo;
    const buildingNodeInfo = { ...pickBuildingFields(buildingInfo), authPlatformId, location };
    buildingNodeInfo.type = constant_1.BUILDING_TYPE;
    const nodeId = spinal_env_viewer_graph_service_1.SpinalGraphService.createNode(buildingNodeInfo, undefined);
    return spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(nodeId);
}
async function formatBuildingNode(buildingNode) {
    const buildingInfo = buildingNode.info.get();
    const buildingDetail = await getBuildingDetail(buildingInfo);
    return Object.assign({}, publicBuildingInfo(buildingInfo), { detail: buildingDetail });
}
async function getBuildingDetail(buildingInfo) {
    if (buildingInfo.authPlatformId) {
        const { address, portalUrls, ...detail } = await buildingReader_service_1.BuildingReaderService.getInstance().readBuilding(buildingInfo.authPlatformId);
        return detail;
    }
    return getBuildingDetailsByAPI(buildingInfo.apiUrl, buildingInfo.tokenToUse);
}
async function getBuildingDetailsByAPI(batimenApiUrl, tokenToUse) {
    const [detail, area] = await Promise.all([
        _getBuildingTypeCount(batimenApiUrl, tokenToUse),
        _getBuildingArea(batimenApiUrl, tokenToUse)
    ]);
    return { ...detail, area };
}
function _getBuildingTypeCount(batimentUrl, tokenToUse) {
    // return axios.get(`${batimentUrl}/api/v1/geographicContext/tree`)
    return axios_1.default.get(`${batimentUrl}/api/v1/floor/list`, { timeout: BUILDING_API_TIMEOUT, headers: { 'Authorization': tokenToUse ? `Bearer ${tokenToUse}` : '' } })
        .then(res => _getBuildingItemsOccurance(res.data))
        .catch(error => ([401, 403].includes(error?.response?.status) ? { accessDenied: true } : {}));
}
function _getBuildingArea(batimentUrl, tokenToUse) {
    return axios_1.default
        .get(`${batimentUrl}/api/v1/building/read`, { timeout: BUILDING_API_TIMEOUT, headers: { 'Authorization': tokenToUse ? `Bearer ${tokenToUse}` : '' } })
        .then((response) => Number(response.data?.area) || 0)
        .catch((err) => 0);
}
function _getBuildingItemsOccurance(buildingItems) {
    if (!Array.isArray(buildingItems))
        return {}; // not a building API (an html page for example)
    const obj = {
        "geographicFloor": buildingItems.length,
    };
    // function countItemOccurance(item: any) {
    //     if (!item) return;
    //     obj[item.type] = obj[item.type] ? obj[item.type] + 1 : 1;
    //     (item.children || []).forEach((element: any) => countItemOccurance(element));
    // }
    // countItemOccurance(buildingItems);
    return obj;
}
async function _findChildInContext(startNode, nodeIdOrName, context) {
    const children = await startNode.getChildrenInContext(context);
    return children.find(el => {
        if (el.getId().get() === nodeIdOrName || el.getName().get() === nodeIdOrName) {
            //@ts-ignore
            spinal_env_viewer_graph_service_1.SpinalGraphService._addNode(el);
            return true;
        }
        return false;
    });
}
function formatBuildingStructure(building) {
    const buildingDetails = building.node.info.get();
    return {
        ...publicBuildingInfo(buildingDetails),
        hasToken: Boolean(buildingDetails.tokenToUse),
        apps: building.apps.map(el => el.info.get()),
        apis: building.apis.map(el => el.info.get())
    };
}
/** what a client may write on a building: the rest (id, type, location, authPlatformId) is set by PAM */
const EDITABLE_FIELDS = ["name", "aliasName", "bosUrl", "apiUrl", "clientId", "clientSecret", "address", "description", "tokenToUse", "cpProfileName"];
const URL_FIELDS = ["bosUrl", "apiUrl"];
/** the editable fields present in the data, trimmed, the URLs without their final slash */
function pickBuildingFields(data) {
    const fields = {};
    for (const key of EDITABLE_FIELDS) {
        if (data[key] === undefined || data[key] === null)
            continue;
        const value = typeof data[key] === "string" ? data[key].trim() : data[key];
        fields[key] = URL_FIELDS.includes(key) ? String(value).replace(/\/+$/, "") : value;
    }
    return fields;
}
/** the URL in a comparable form (host in lower case, no final slash); undefined when it is not an http(s) URL */
function parseHttpUrl(url) {
    try {
        const parsed = new URL(String(url || "").trim());
        if (!["http:", "https:"].includes(parsed.protocol))
            return undefined;
        return parsed.href.replace(/\/+$/, "");
    }
    catch (error) {
        return undefined;
    }
}
function isSameUrl(first, second) {
    const url = parseHttpUrl(first);
    return url !== undefined && url === parseHttpUrl(second);
}
function assertHttpUrl(url, label) {
    if (!parseHttpUrl(url))
        throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_REQUEST, `${label} n'est pas une URL valide : elle doit commencer par http:// ou https://`);
}
/** the pasted URL is the one of the API, or of one of its pages (/api/v1, documentation) */
function isUrlOfApi(url, apiUrl) {
    const [pasted, api] = [parseHttpUrl(url), parseHttpUrl(apiUrl)];
    return pasted !== undefined && api !== undefined && (pasted === api || pasted.startsWith(`${api}/`));
}
function assertNotUsed(apiUrl, otherBuildings) {
    const duplicate = otherBuildings.find((other) => isSameUrl(other.apiUrl, apiUrl));
    if (duplicate)
        throw new AuthError_1.OtherError(constant_1.HTTP_CODES.CONFLICT, `Cette API est déjà utilisée par le bâtiment « ${duplicate.name} »`);
}
/** Refuses an incomplete building; unknown: the fields that nobody could find, which do not block the rest. */
function assertBuildingInfo(building, unknown = []) {
    const required = { name: "Le nom", address: "L'adresse", bosUrl: "L'URL du portail", apiUrl: "L'URL de l'API" };
    for (const [key, label] of Object.entries(required)) {
        if (!building[key] && !unknown.includes(key))
            throw new AuthError_1.OtherError(constant_1.HTTP_CODES.BAD_REQUEST, `${label} est obligatoire`);
    }
    if (building.bosUrl)
        assertHttpUrl(building.bosUrl, required.bosUrl);
    assertHttpUrl(building.apiUrl, required.apiUrl);
}
function toBuildingConnection({ geographicFloor, area, accessDenied, deniedReason }) {
    if (accessDenied)
        return { status: "denied", ...(deniedReason && { reason: deniedReason }) };
    if (geographicFloor === undefined)
        return { status: "unreachable" };
    return { status: "connected", floors: geographicFloor, area };
}
//# sourceMappingURL=buildingUtils.js.map