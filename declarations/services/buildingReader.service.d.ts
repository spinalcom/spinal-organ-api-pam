import { IAvailableBuilding, IBuildingReading } from "../interfaces";
/**
 * Reads the buildings through the auth platform, without any token to store: auth signs a one-minute
 * authorization, only good for the summary of one bos_config, which checks it with auth.
 */
export declare class BuildingReaderService {
    private static instance;
    private constructor();
    static getInstance(): BuildingReaderService;
    /** The bos_config registered in auth that PAM may read. */
    getAvailableBuildings(): Promise<IAvailableBuilding[]>;
    /** The live information of a building, with its address and the interfaces its bos_config accepts. */
    readBuilding(authPlatformId: string): Promise<IBuildingReading>;
    private _requestAuth;
    private _outdatedAuthError;
}
