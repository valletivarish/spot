import type { Db } from "mongodb";
import { cityByName } from "./cities";
import { latLngOf } from "./geo";

export const TOWN_REACH_KM = 50;

/**
 * The cities whose people, posts, groups and rooms you see. In a big city that's the city. Anywhere else it's every
 * town within 50 km too, so living in a small place doesn't mean an empty app.
 */
export async function reachOf(d: Db, me: { city?: string; location?: unknown }): Promise<string[]> {
  const city = me.city ?? "";
  const at = latLngOf(me.location);
  if (!at || cityByName(city)) return city ? [city] : [];
  const near = (await d.collection("users").distinct("city", { location: { $geoWithin: { $centerSphere: [[at.lng, at.lat], TOWN_REACH_KM / 6378.1] } } })) as unknown[];
  return [...new Set([city, ...near.filter((c): c is string => typeof c === "string")])].filter(Boolean);
}
