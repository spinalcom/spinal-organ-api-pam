import axios from "axios";
import { HTTP_CODES } from "../constant";
import { IFoundAddress, ILocation } from "../interfaces";
import { OtherError } from "../security/AuthError";
import { toPosition } from "../utils/position";

const REQUEST_TIMEOUT = 8000;
const MIN_LENGTH = 3;
const MAX_LENGTH = 200;
const MAX_RESULTS = 5;
const SUGGESTION_SCORE = 0.5;
const SURE_SCORE = 0.8; // below, the French service may have placed a foreign address in France

/**
 * Finds the position of the addresses with two public services:
 * - the French one (IGN Géoplateforme), made for suggestions while typing;
 * - OpenStreetMap (Nominatim), worldwide, whose usage policy wants no suggestion while typing, one request
 *   per second at most, and the name of the application in the User-Agent (without it, it answers 403).
 */
export class AddressService {
    private static instance: AddressService;
    public worldDelay = 1100;
    private worldQueue: Promise<unknown> = Promise.resolve();

    private constructor() { }

    public static getInstance(): AddressService {
        if (!this.instance) this.instance = new AddressService();
        return this.instance;
    }

    /** The addresses that match a text. Throws when the service does not answer. */
    public async search(text: string, worldwide: boolean = false): Promise<IFoundAddress[]> {
        const address = cleanAddress(text);
        if (address.length < MIN_LENGTH) return [];

        try {
            return await (worldwide ? this._searchWorld(address, MAX_RESULTS) : this._searchFrance(address, SUGGESTION_SCORE));
        } catch (error) {
            console.warn("Could not search an address:", error?.message);
            throw new OtherError(HTTP_CODES.BAD_GATEWAY, "Le service d'adresses ne répond pas");
        }
    }

    /** The position of an address; empty when it is not found: the building is then only missing from the map. */
    public async locate(text: string): Promise<ILocation> {
        const address = cleanAddress(text);
        if (address.length < MIN_LENGTH) return {};

        for (const search of [() => this._searchWorld(address, 1), () => this._searchFrance(address, SURE_SCORE)]) {
            try {
                const [found] = await search();
                if (found) return { lat: found.lat, lng: found.lng };
            } catch (error) {
                console.warn("Could not locate a building address:", error?.message);
            }
        }
        return {};
    }

    private async _searchFrance(address: string, minScore: number): Promise<IFoundAddress[]> {
        const { data } = await axios.get(process.env.GEOCODER_FRANCE_URL || "https://data.geopf.fr/geocodage/search", {
            params: { q: address, limit: MAX_RESULTS, autocomplete: 1 },
            timeout: REQUEST_TIMEOUT,
        });
        return toAddresses(data?.features, ({ properties, geometry }) => {
            const [lng, lat] = geometry.coordinates;
            return properties.score >= minScore && { label: properties.label, lat, lng };
        });
    }

    private async _searchWorld(address: string, limit: number): Promise<IFoundAddress[]> {
        const request = this.worldQueue.then(() => axios.get(process.env.GEOCODER_WORLD_URL || "https://nominatim.openstreetmap.org/search", {
            params: { q: address, limit, format: "jsonv2", "accept-language": "fr" },
            headers: { "User-Agent": process.env.GEOCODER_USER_AGENT || "building-portfolio-manager/1.0" },
            timeout: REQUEST_TIMEOUT,
        }));
        const pause = () => new Promise((resolve) => setTimeout(resolve, this.worldDelay));
        this.worldQueue = request.then(pause, pause);

        const { data } = await request;
        return toAddresses(data, ({ display_name, lat, lon }) => ({ label: display_name, lat, lng: lon }));
    }
}

/** the French service refuses a text that starts with a sign, or longer than 200 characters */
function cleanAddress(text: string): string {
    if (typeof text !== "string") return "";
    return text.trim().replace(/^[^\p{L}\p{N}]+/u, "").slice(0, MAX_LENGTH);
}

function toAddresses(results: any, read: (result: any) => IFoundAddress | false): IFoundAddress[] {
    if (!Array.isArray(results)) throw new Error("unexpected answer");

    const addresses: IFoundAddress[] = [];
    for (const result of results) {
        const address = read(result);
        const position = address && toPosition(address);
        if (address && position) addresses.push({ label: address.label, ...position });
    }
    return addresses;
}
