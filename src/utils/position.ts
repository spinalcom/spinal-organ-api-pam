/** the position as numbers, or undefined when it is missing or not on Earth */
export function toPosition(location: any): { lat: number; lng: number } | undefined {
    const [lat, lng] = [location?.lat, location?.lng].map((value) => (value === null || value === "" ? NaN : Number(value)));
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : undefined;
}
