import type { Db } from "mongodb";
import { cityNear, nearestNeighborhood, placeName, type LatLng } from "./geo";
import { canonicalCity } from "./cities";

export type Place = { city: string; neighborhood: string; state: string; country: string };
type Row = Place & { _id: string; at: Date };

const tidy = (s: unknown) => (typeof s === "string" ? s.replace(/\s+(district|tahsil|tehsil|taluka?|mandal|subdistrict)$/i, "").trim().slice(0, 80) : "");

/** What the map calls a place. In a village the district is the "city", so neighbours in small places still find each other. */
export function nameFrom(a: Record<string, string | undefined>): Place {
  return {
    city: tidy(a.city || a.town || a.municipality || a.state_district || a.county || a.state),
    neighborhood: tidy(a.suburb || a.neighbourhood || a.quarter || a.city_district || a.village || a.hamlet || a.town || a.city),
    state: tidy(a.state),
    country: (a.country_code ?? "").toUpperCase(),
  };
}

/**
 * The area, city, state and country at a point, always worked out here and never taken from the phone.
 * Each square of about 1 km is asked once and kept, so OpenStreetMap is not asked again for every person.
 */
// ponytail: the public OpenStreetMap server allows about one question a second; use a paid or own geocoder before a big launch
export async function placeAt(d: Db, at: LatLng): Promise<Place | null> {
  const lat = at.lat.toFixed(2);
  const lon = at.lng.toFixed(2);
  const names = d.collection<Row>("placeNames");
  let p: Place | null = await names.findOne({ _id: `${lat},${lon}` });
  if (!p) {
    try {
      const q = new URLSearchParams({ lat, lon, format: "json", zoom: "16", addressdetails: "1", "accept-language": "en" });
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?${q}`, { headers: { "User-Agent": "Spot/1.0 (hyperlocal community app)" }, cache: "no-store", signal: AbortSignal.timeout(6000) });
      const a = r.ok ? ((await r.json()).address as Record<string, string> | undefined) : undefined;
      if (a) {
        p = nameFrom(a);
        await names.updateOne({ _id: `${lat},${lon}` }, { $set: { ...p, at: new Date() } }, { upsert: true });
      }
    } catch {} // no answer: the cities we know can still be named below
  }
  // around the big cities the map gives many names (Rangareddy, Gurugram); we use one
  const known = cityNear(at);
  if (!known && !p?.city) return null;
  return {
    city: known?.name ?? canonicalCity(p!.city),
    neighborhood: placeName(p?.neighborhood) || nearestNeighborhood(at)?.name || "",
    state: p?.state || known?.state || "",
    country: p?.country || (known ? "IN" : ""),
  };
}
