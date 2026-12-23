"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toPosition = toPosition;
/** the position as numbers, or undefined when it is missing or not on Earth */
function toPosition(location) {
    const [lat, lng] = [location?.lat, location?.lng].map((value) => (value === null || value === "" ? NaN : Number(value)));
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : undefined;
}
//# sourceMappingURL=position.js.map