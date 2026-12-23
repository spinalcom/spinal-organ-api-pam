import { IFoundAddress, ILocation } from "../interfaces";
/**
 * Finds the position of the addresses with two public services:
 * - the French one (IGN Géoplateforme), made for suggestions while typing;
 * - OpenStreetMap (Nominatim), worldwide, whose usage policy wants no suggestion while typing, one request
 *   per second at most, and the name of the application in the User-Agent (without it, it answers 403).
 */
export declare class AddressService {
    private static instance;
    worldDelay: number;
    private worldQueue;
    private constructor();
    static getInstance(): AddressService;
    /** The addresses that match a text. Throws when the service does not answer. */
    search(text: string, worldwide?: boolean): Promise<IFoundAddress[]>;
    /** The position of an address; empty when it is not found: the building is then only missing from the map. */
    locate(text: string): Promise<ILocation>;
    private _searchFrance;
    private _searchWorld;
}
