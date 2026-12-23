import type { Db } from "mongodb";
import { areasOf } from "./geo";

/** The areas we know for a city, plus any others people there have named. Empty for no city. */
export async function areasIn(d: Db, city?: string): Promise<string[]> {
  if (!city) return [];
  const used = ((await d.collection("users").distinct("neighborhood", { city })) as unknown[]).filter((x): x is string => typeof x === "string" && x.length > 0);
  return [...new Set([...areasOf(city).map((a) => a.name), ...used])].sort();
}
