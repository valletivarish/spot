import type { Db } from "mongodb";
import { areaFor, isJunkName } from "./dating";
import { EVENING_VENUES, type EveningVenue } from "./evenings";
import { latLngOf } from "./geo";

/** Approved places in a city that an evening could point to. */
export async function eveningVenues(d: Db, city?: string): Promise<EveningVenue[]> {
  if (!city) return [];
  const rows = await d
    .collection("businesses")
    .find({ status: "approved", city, bizType: { $in: EVENING_VENUES } }, { projection: { name: 1, neighborhood: 1, bizType: 1, location: 1 } })
    .limit(200)
    .toArray();
  return rows
    .filter((b) => !isJunkName(String(b.name ?? "")))
    .map((b) => ({ businessId: String(b._id), name: String(b.name), area: areaFor(String(b.name), b.neighborhood as string) || String(b.neighborhood ?? ""), kind: String(b.bizType), at: latLngOf(b.location) }));
}

/** The part of a person an evening is worked out from. */
export const sideOf = (u: { _id?: unknown; interests?: unknown; neighborhood?: unknown; city?: unknown }) => ({
  id: String(u._id),
  interests: (u.interests as string[] | undefined) ?? [],
  neighborhood: u.neighborhood as string | undefined,
  city: u.city as string | undefined,
});
