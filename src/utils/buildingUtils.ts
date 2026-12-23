import axios from "axios";
import { BUILDING_TYPE, HTTP_CODES } from "../constant";
import { OtherError } from "../security/AuthError";
import { BuildingReaderService } from "../services/buildingReader.service";
import { IBuilding, IBuildingConnection, IBuildingCreation, IBuildingDetail, IBuildingDetails } from "../interfaces";
import { SpinalContext, SpinalNode } from "spinal-model-graph";
import { SpinalGraphService } from "spinal-env-viewer-graph-service";


const BUILDING_API_TIMEOUT = 10000; // a building that does not answer must not hold the request

/**
 * The information of a building without the secrets PAM uses to call its API:
 * they never leave PAM, not even for the administrators.
 */
export function publicBuildingInfo<T extends { [key: string]: any }>(buildingInfo: T): T {
    // detail: copy of the live values that older versions stored at creation, never updated
    const { tokenToUse, clientSecret, detail, ...publicInfo } = buildingInfo;
    return publicInfo as unknown as T;
}

export async function createBuildingNode(buildingInfo: IBuildingCreation): Promise<SpinalNode> {

    const { authPlatformId, location } = buildingInfo;
    const buildingNodeInfo = { ...pickBuildingFields(buildingInfo), authPlatformId, location } as IBuilding;
    buildingNodeInfo.type = BUILDING_TYPE;

    const nodeId = SpinalGraphService.createNode(buildingNodeInfo, undefined);
    return SpinalGraphService.getRealNode(nodeId);
}



export async function formatBuildingNode(buildingNode: SpinalNode): Promise<IBuilding> {
    const buildingInfo = buildingNode.info.get();
    const buildingDetail = await getBuildingDetail(buildingInfo);
    return Object.assign({}, publicBuildingInfo(buildingInfo), { detail: buildingDetail }) as IBuilding;
}

export async function getBuildingDetail(buildingInfo: IBuilding): Promise<IBuildingDetail> {
    if (buildingInfo.authPlatformId) {
        const { address, portalUrls, ...detail } = await BuildingReaderService.getInstance().readBuilding(buildingInfo.authPlatformId);
        return detail;
    }

    return getBuildingDetailsByAPI(buildingInfo.apiUrl, buildingInfo.tokenToUse);
}

export async function getBuildingDetailsByAPI(batimenApiUrl: string, tokenToUse: string): Promise<IBuildingDetail> {
    const [detail, area] = await Promise.all([
        _getBuildingTypeCount(batimenApiUrl, tokenToUse),
        _getBuildingArea(batimenApiUrl, tokenToUse)
    ]);

    return { ...detail, area };
}




function _getBuildingTypeCount(batimentUrl: string, tokenToUse?: string): Promise<IBuildingDetail> {
    // return axios.get(`${batimentUrl}/api/v1/geographicContext/tree`)
    return axios.get(`${batimentUrl}/api/v1/floor/list`, { timeout: BUILDING_API_TIMEOUT, headers: { 'Authorization': tokenToUse ? `Bearer ${tokenToUse}` : '' } })
        .then(res => _getBuildingItemsOccurance(res.data))
        .catch(error => ([401, 403].includes(error?.response?.status) ? { accessDenied: true } : {}));
}

function _getBuildingArea(batimentUrl: string, tokenToUse?: string): Promise<number> {
    return axios
        .get(`${batimentUrl}/api/v1/building/read`, { timeout: BUILDING_API_TIMEOUT, headers: { 'Authorization': tokenToUse ? `Bearer ${tokenToUse}` : '' } })
        .then((response) => Number(response.data?.area) || 0)
        .catch((err) => 0);
}


function _getBuildingItemsOccurance(buildingItems: any): { [key: string]: number } {
    if (!Array.isArray(buildingItems)) return {}; // not a building API (an html page for example)

    const obj: { [key: string]: number } = {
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

async function _findChildInContext(startNode: SpinalNode, nodeIdOrName: string, context: SpinalContext): Promise<SpinalNode> {
    const children = await startNode.getChildrenInContext(context);
    return children.find(el => {
        if (el.getId().get() === nodeIdOrName || el.getName().get() === nodeIdOrName) {
            //@ts-ignore
            SpinalGraphService._addNode(el);
            return true;
        }
        return false;
    })
}


export function formatBuildingStructure(building: IBuildingDetails) {
    const buildingDetails = building.node.info.get();

    return {
        ...publicBuildingInfo(buildingDetails),
        hasToken: Boolean(buildingDetails.tokenToUse),
        apps: building.apps.map(el => el.info.get()),
        apis: building.apis.map(el => el.info.get())
    }
}


/** what a client may write on a building: the rest (id, type, location, authPlatformId) is set by PAM */
const EDITABLE_FIELDS = ["name", "aliasName", "bosUrl", "apiUrl", "clientId", "clientSecret", "address", "description", "tokenToUse", "cpProfileName"];
const URL_FIELDS = ["bosUrl", "apiUrl"];

/** the editable fields present in the data, trimmed, the URLs without their final slash */
export function pickBuildingFields(data: { [key: string]: any }): Partial<IBuilding> {
    const fields: { [key: string]: any } = {};
    for (const key of EDITABLE_FIELDS) {
        if (data[key] === undefined || data[key] === null) continue;
        const value = typeof data[key] === "string" ? data[key].trim() : data[key];
        fields[key] = URL_FIELDS.includes(key) ? String(value).replace(/\/+$/, "") : value;
    }
    return fields;
}

/** the URL in a comparable form (host in lower case, no final slash); undefined when it is not an http(s) URL */
export function parseHttpUrl(url: string): string | undefined {
    try {
        const parsed = new URL(String(url || "").trim());
        if (!["http:", "https:"].includes(parsed.protocol)) return undefined;
        return parsed.href.replace(/\/+$/, "");
    } catch (error) {
        return undefined;
    }
}

export function isSameUrl(first: string, second: string): boolean {
    const url = parseHttpUrl(first);
    return url !== undefined && url === parseHttpUrl(second);
}

export function assertHttpUrl(url: string, label: string): void {
    if (!parseHttpUrl(url)) throw new OtherError(HTTP_CODES.BAD_REQUEST, `${label} n'est pas une URL valide : elle doit commencer par http:// ou https://`);
}

/** the pasted URL is the one of the API, or of one of its pages (/api/v1, documentation) */
export function isUrlOfApi(url: string, apiUrl: string): boolean {
    const [pasted, api] = [parseHttpUrl(url), parseHttpUrl(apiUrl)];
    return pasted !== undefined && api !== undefined && (pasted === api || pasted.startsWith(`${api}/`));
}

export function assertNotUsed(apiUrl: string, otherBuildings: IBuilding[]): void {
    const duplicate = otherBuildings.find((other) => isSameUrl(other.apiUrl, apiUrl));
    if (duplicate) throw new OtherError(HTTP_CODES.CONFLICT, `Cette API est déjà utilisée par le bâtiment « ${duplicate.name} »`);
}

/** Refuses an incomplete building; unknown: the fields that nobody could find, which do not block the rest. */
export function assertBuildingInfo(building: Partial<IBuilding>, unknown: string[] = []): void {
    const required = { name: "Le nom", address: "L'adresse", bosUrl: "L'URL du portail", apiUrl: "L'URL de l'API" };
    for (const [key, label] of Object.entries(required)) {
        if (!building[key] && !unknown.includes(key)) throw new OtherError(HTTP_CODES.BAD_REQUEST, `${label} est obligatoire`);
    }
    if (building.bosUrl) assertHttpUrl(building.bosUrl, required.bosUrl);
    assertHttpUrl(building.apiUrl, required.apiUrl);
}

export function toBuildingConnection({ geographicFloor, area, accessDenied, deniedReason }: IBuildingDetail): IBuildingConnection {
    if (accessDenied) return { status: "denied", ...(deniedReason && { reason: deniedReason }) };
    if (geographicFloor === undefined) return { status: "unreachable" };
    return { status: "connected", floors: geographicFloor, area };
}
