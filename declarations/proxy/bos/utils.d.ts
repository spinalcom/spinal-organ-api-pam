import { ProxyOptions } from "express-http-proxy";
import { IBuilding } from "../../interfaces";
export declare function isTryingToDownloadSvf(req: any): boolean;
/** the routes PAM calls with the token of the building, for its users */
export declare function usesBuildingToken(endpoint: string): boolean;
/** PAM has just checked the token of the application: a building that finds it invalid has no profile for it */
export declare function isUnknownInBuilding(answer: string): boolean;
export declare function _formatBuildingResponse(building: IBuilding): {
    name: string;
    _id: any;
    id: any;
    address: string;
    description: string;
    urlBos: string;
    type: any;
    localisation: import("../../interfaces").ILocation;
};
export declare function getBuildingsAuthorizedToProfile(tokenInfo: any): Promise<any[]>;
export declare function getAppProfileBuildings(tokenInfo: any): Promise<any[]>;
export declare function getUserProfileBuildings(tokenInfo: any): Promise<any[]>;
export declare function formatUri(argUrl: string, uri: string): string;
export declare function canAccess(buildingId: string, profileId: string, isAppProfile: boolean): Promise<boolean>;
export declare const proxyOptions: (useV1: boolean) => ProxyOptions;
export declare function profileHasAccessToBuilding(profileId: string, buildingId: string, isAppProfile: boolean): Promise<import("spinal-model-graph").SpinalNode<any>>;
export declare function _get_method(method: string, statusCode: number): "READ" | "ADD" | "DEL" | "ERROR";
export declare function getProfileIdInTokenInfo(tokenInfo: any): string;
