// Client-safe neighborhood data (no DB). Used by onboarding, create, scout.
export interface Neighborhood {
  id: string;
  name: string;
  city: string;
  center: [number, number]; // [lng, lat]
}

import { CITIES, cityByName, type City } from "./cities";

/** Where Spot started, and the fullest city. Not a default for anyone: new accounts pick or share theirs. */
export const HOME_CITY = "Hyderabad";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Every area we know, across the launch cities. */
export const NEIGHBORHOODS: Neighborhood[] = CITIES.flatMap((c) =>
  c.areas.map(([name, lng, lat]) => ({ id: slug(name), name, city: c.name, center: [lng, lat] as [number, number] })),
);

/** Areas of one city, for pickers. */
export const areasOf = (city: unknown): Neighborhood[] => {
  const c = cityByName(city);
  return c ? NEIGHBORHOODS.filter((n) => n.city === c.name) : [];
};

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

const CELL = 0.018; // degrees of latitude, about 2 km
/** The middle of the ~2 km square a point falls in. The squares never move, so asking again tells you nothing new. */
const snap = ({ lat, lng }: LatLng): LatLng => {
  const row = (Math.floor(lat / CELL) + 0.5) * CELL;
  const w = CELL / Math.max(Math.cos((row * Math.PI) / 180), 0.01);
  return { lat: row, lng: (Math.floor(lng / w) + 0.5) * w };
};

/** Distance between two people, coarse on purpose: whole km between squares, so nobody's home can be worked out. 1 means under 2 km. */
export function roughKm(a: LatLng | null | undefined, b: LatLng | null | undefined): number | null {
  const km = a && b ? distanceKm(snap(a), snap(b)) : null;
  return km == null ? null : Math.max(1, Math.round(km));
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

/** The launch city you're in or next to (within its radius), if any. */
export function cityNear(p: LatLng | null | undefined): City | undefined {
  let best: City | undefined;
  let bestKm = Infinity;
  for (const c of CITIES) {
    const km = distanceKm(p, { lng: c.center[0], lat: c.center[1] });
    if (km != null && km <= c.radiusKm && km < bestKm) [best, bestKm] = [c, km];
  }
  return best;
}

export type Landmark = { name: string; lng: number; lat: number; bearing: number };

/** 3D Spotlight stops for a city; Hyderabad's when we don't know the city's skyline yet. */
export function landmarksFor(city: unknown): Landmark[] {
  const c = cityByName(city) ?? CITIES[0];
  return c.landmarks.map(([name, lng, lat, bearing]) => ({ name, lng, lat, bearing }));
}

/** "Nearby" was saved as a stand-in when a place had no name; it is not a place. */
export const placeName = (s: unknown) => (typeof s === "string" && s.trim() && s !== "Nearby" ? s.trim() : "");

/** The search radius choices for Explore, in km. */
export const RADII = [5, 10] as const;
export type Radius = (typeof RADII)[number];
