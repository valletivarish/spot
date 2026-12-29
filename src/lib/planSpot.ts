import { cityByName } from "./cities";
import { areasOf, latLngOf, nearestNeighborhood, toPoint } from "./geo";

const at = ([lng, lat]: [number, number]) => toPoint({ lat, lng });
const round = (n: number) => Math.round(n / 0.02) * 0.02; // about 2 km

/** A picked venue's point. The numbers only count along with the venue's name, so a bare position is never taken for a place. */
export function pickedSpot(venueName: string, lat: unknown, lng: unknown) {
  if (!venueName || typeof lat !== "number" || typeof lng !== "number") return null;
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? toPoint({ lat, lng }) : null;
}

/** Where to put a plan with no picked venue: the area's centre, never where the host is standing, since everyone can see it. */
export function roughSpot(area: string, city: string | undefined, host: unknown) {
  const me = latLngOf(host);
  const center = (areasOf(city).find((n) => n.name === area) ?? nearestNeighborhood(me, 10))?.center ?? cityByName(city)?.center;
  return center ? at(center) : me ? toPoint({ lat: round(me.lat), lng: round(me.lng) }) : null;
}

type Saved = Record<string, unknown>;
/** The real place of a saved plan, or null when it's only an area. Older plans with no venue hold where the host stood, so they count as an area too. */
export const venueSpot = (a: Saved) => (a.approx || !a.venueName ? null : latLngOf(a.location));
/** Where to pin a saved plan for everyone to see. */
export const pinSpot = (a: Saved) => (a.approx || a.venueName || !a.location ? latLngOf(a.location) : latLngOf(roughSpot(String(a.neighborhood ?? ""), a.city as string | undefined, a.location)));
