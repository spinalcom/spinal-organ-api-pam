import { SpinalNode } from "spinal-env-viewer-graph-service";
export interface ILocation {
    lat?: number;
    lng?: number;
    [key: string]: any;
}
export interface IFoundAddress {
    label: string;
    lat: number;
    lng: number;
}
export interface IBuilding {
    name: string;
    aliasName: string;
    bosUrl: string;
    apiUrl: string;
    clientId?: string;
    clientSecret?: string;
    address: string;
    description: string;
    authPlatformId?: string;
    tokenToUse?: string;
    cpProfileName?: string;
    location?: ILocation;
    [key: string]: any;
}
/** the answer of a building's API to PAM: denied when it refuses the token, unreachable when it is not a bos_config or does not answer */
export interface IBuildingConnection {
    status: "connected" | "denied" | "unreachable";
    floors?: number;
    area?: number;
    reason?: IBuildingDeniedReason;
}
/** not-allowed: the type of PAM in auth is not PAM; not-registered: the building is not in auth; refused: by the building itself;
 *  auth-link: the building could not check the token with auth, it is not linked to auth or cannot reach it */
export type IBuildingDeniedReason = "not-allowed" | "not-registered" | "refused" | "auth-link";
/** geographicFloor is missing when the building could not be read; accessDenied: it answers but refuses PAM */
export interface IBuildingDetail {
    geographicFloor?: number;
    area?: number;
    indicators?: {
        profileName: string;
        endpoints: {
            name: string;
            currentValue?: any;
            unit?: string;
        }[];
    }[];
    accessDenied?: boolean;
    deniedReason?: IBuildingDeniedReason;
}
/** a building read through auth: its live values, and what completes its description */
export type IBuildingReading = IBuildingDetail & {
    address?: string;
    portalUrls?: string[];
};
/** a bos_config registered in auth */
export interface IAvailableBuilding {
    id: string;
    name: string;
    apiUrl: string;
    portalUrl?: string;
    address?: string;
}
/** signedIn: false when the user has to sign in on the portal */
export interface IBuildingOpening {
    url: string;
    signedIn: boolean;
}
/** what auth and bos_config know of a building, to fill the form before it is added */
export interface IFoundBuilding {
    name: string;
    address: string;
    bosUrl: string;
    apiUrl: string;
    floors: number;
    area: number;
    indicatorProfiles: string[];
}
export interface IBuildingConnectionTest {
    apiUrl: string;
    tokenToUse?: string;
    buildingId?: string;
}
/** the API URL is enough: the rest is read from auth and bos_config, unless it is given; with a token, everything is given */
export type IBuildingCreation = Partial<IBuilding> & {
    apiUrl: string;
    appIds?: string[];
    apiIds?: string[];
};
export interface IBuildingDetails {
    node: SpinalNode;
    apps: SpinalNode[];
    apis: SpinalNode[];
}
export type IEditBuilding = IBuilding & {
    authorizeAppIds?: string[];
    authorizeApiIds?: string[];
    unauthorizeAppIds?: string[];
    unauthorizeApiIds?: string[];
};
