// Client-safe neighborhood data (no DB). Used by onboarding, create, scout.
export interface Neighborhood {
  id: string;
  name: string;
  city: string;
  center: [number, number]; // [lng, lat]
}

/** Spot is built for Hyderabad. New accounts start here until their location says otherwise. */
export const HOME_CITY = "Hyderabad";

export const NEIGHBORHOODS: Neighborhood[] = [
  { id: "gachibowli", name: "Gachibowli", city: "Hyderabad", center: [78.3489, 17.4401] },
  { id: "madhapur", name: "Madhapur", city: "Hyderabad", center: [78.3915, 17.4483] },
  { id: "hitech-city", name: "Hitech City", city: "Hyderabad", center: [78.3756, 17.4453] },
  { id: "kondapur", name: "Kondapur", city: "Hyderabad", center: [78.3618, 17.4615] },
  { id: "jubilee-hills", name: "Jubilee Hills", city: "Hyderabad", center: [78.4072, 17.4316] },
  { id: "banjara-hills", name: "Banjara Hills", city: "Hyderabad", center: [78.4376, 17.4156] },
  { id: "kukatpally", name: "Kukatpally", city: "Hyderabad", center: [78.4011, 17.4849] },
  { id: "begumpet", name: "Begumpet", city: "Hyderabad", center: [78.4672, 17.4447] },
  { id: "secunderabad", name: "Secunderabad", city: "Hyderabad", center: [78.4983, 17.4399] },
  { id: "khairatabad", name: "Khairatabad", city: "Hyderabad", center: [78.4636, 17.4126] },
  { id: "charminar", name: "Charminar", city: "Hyderabad", center: [78.4747, 17.3616] },
];

export function neighborhoodByName(name?: string): Neighborhood | undefined {
  return NEIGHBORHOODS.find((n) => n.name === name);
}

export function pointFor(name?: string) {
  const n = neighborhoodByName(name) ?? NEIGHBORHOODS[0];
  return { type: "Point" as const, coordinates: n.center };
}

export type LatLng = { lat: number; lng: number };

/**
 * A stored location as { lat, lng }. Accepts GeoJSON ({ type: "Point", coordinates: [lng, lat] }),
 * which is how locations are saved, and the older { lat, lng } shape some accounts still have.
 */
export function latLngOf(loc: unknown): LatLng | null {
  if (!loc || typeof loc !== "object") return null;
  const c = (loc as { coordinates?: unknown }).coordinates;
  if (Array.isArray(c) && c.length === 2 && c.every((n) => Number.isFinite(n))) return { lng: c[0] as number, lat: c[1] as number };
  const { lat, lng } = loc as { lat?: unknown; lng?: unknown };
  if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat: lat as number, lng: lng as number };
  return null;
}

/** GeoJSON point for storing, so the 2dsphere index reads it the right way round. */
export const toPoint = ({ lat, lng }: LatLng) => ({ type: "Point" as const, coordinates: [lng, lat] as [number, number] });

/** Straight-line distance in km, to one decimal. */
export function distanceKm(a: LatLng | null | undefined, b: LatLng | null | undefined): number | null {
  if (!a || !b) return null;
  const R = 6371;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(s)) * 10) / 10;
}

/** The known neighbourhood whose centre is closest, if one is within maxKm. */
export function nearestNeighborhood(p: LatLng | null | undefined, maxKm = 5): Neighborhood | undefined {
  let best: Neighborhood | undefined;
  let bestKm = Infinity;
  for (const n of NEIGHBORHOODS) {
    const km = distanceKm(p, { lng: n.center[0], lat: n.center[1] });
    if (km != null && km < bestKm) [best, bestKm] = [n, km];
  }
  return bestKm <= maxKm ? best : undefined;
}

/** "Nearby" was saved as a stand-in when a place had no name; it is not a place. */
export const placeName = (s: unknown) => (typeof s === "string" && s.trim() && s !== "Nearby" ? s.trim() : "");

/** The search radius choices for Explore, in km. */
export const RADII = [5, 10] as const;
export type Radius = (typeof RADII)[number];
