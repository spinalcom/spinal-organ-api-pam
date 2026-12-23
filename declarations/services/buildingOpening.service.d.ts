import { IBuilding, IBuildingOpening } from "../interfaces";
/**
 * Opens the portal of a building for the user of PAM. Auth checks the access of the user and gives a link
 * that works once, in this browser; the building then has a session of its own.
 */
export declare class BuildingOpeningService {
    private static instance;
    private constructor();
    static getInstance(): BuildingOpeningService;
    open({ bosUrl, authPlatformId }: IBuilding, userToken: string): Promise<IBuildingOpening>;
}
