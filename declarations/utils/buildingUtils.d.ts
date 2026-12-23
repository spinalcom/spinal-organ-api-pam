import { IBuilding, IBuildingConnection, IBuildingCreation, IBuildingDetail, IBuildingDetails } from "../interfaces";
import { SpinalNode } from "spinal-model-graph";
/**
 * The information of a building without the secrets PAM uses to call its API:
 * they never leave PAM, not even for the administrators.
 */
export declare function publicBuildingInfo<T extends {
    [key: string]: any;
}>(buildingInfo: T): T;
export declare function createBuildingNode(buildingInfo: IBuildingCreation): Promise<SpinalNode>;
export declare function formatBuildingNode(buildingNode: SpinalNode): Promise<IBuilding>;
export declare function getBuildingDetail(buildingInfo: IBuilding): Promise<IBuildingDetail>;
export declare function getBuildingDetailsByAPI(batimenApiUrl: string, tokenToUse: string): Promise<IBuildingDetail>;
export declare function formatBuildingStructure(building: IBuildingDetails): any;
/** the editable fields present in the data, trimmed, the URLs without their final slash */
export declare function pickBuildingFields(data: {
    [key: string]: any;
}): Partial<IBuilding>;
/** the URL in a comparable form (host in lower case, no final slash); undefined when it is not an http(s) URL */
export declare function parseHttpUrl(url: string): string | undefined;
export declare function isSameUrl(first: string, second: string): boolean;
export declare function assertHttpUrl(url: string, label: string): void;
/** the pasted URL is the one of the API, or of one of its pages (/api/v1, documentation) */
export declare function isUrlOfApi(url: string, apiUrl: string): boolean;
export declare function assertNotUsed(apiUrl: string, otherBuildings: IBuilding[]): void;
/** Refuses an incomplete building; unknown: the fields that nobody could find, which do not block the rest. */
export declare function assertBuildingInfo(building: Partial<IBuilding>, unknown?: string[]): void;
export declare function toBuildingConnection({ geographicFloor, area, accessDenied, deniedReason }: IBuildingDetail): IBuildingConnection;
