import { randomInt } from "node:crypto";
import { ObjectId, type Db } from "mongodb";
import { adPhotoFor } from "./covers";
import { distanceKm, latLngOf, type LatLng } from "./geo";

/**
 * Perks are sponsor offers from local businesses ("Free filter coffee with any dosa").
 * They're how sponsors show up in Spot without getting in the way: on the map where the
 * place actually is, and on Home only when one is right next to a plan you're going to.
 */
export type Perk = {
  id: string;
  title: string;
  deal: string;
  business: { id: string; name: string; verified: boolean };
  neighborhood: string;
  lat: number | null;
  lng: number | null;
  photo: string;
  km: number | null; // from you, or from the plan asked about
  left: number | null; // codes left before the cap
  validTo: string;
};

/**
 * Live offers in a city that a business can still pay for.
 * With `id`, just that one offer. With `held` (you already have a code for it), it is returned
 * even if it has since filled up, ended or run out of budget, so you can still show your code.
 */
export async function livePerks(d: Db, city: string, from: LatLng | null, opts: { id?: string; held?: boolean } = {}): Promise<Perk[]> {
  const now = new Date();
  const live = opts.held ? {} : { status: "active", validFrom: { $lte: now }, validTo: { $gte: now } };
  const offers = await d
    .collection("offers")
    .find({ ...live, ...(city ? { city } : {}), ...(opts.id && ObjectId.isValid(opts.id) ? { _id: new ObjectId(opts.id) } : {}) })
    .limit(60)
    .toArray();
  const bizIds = [...new Set(offers.map((o) => String(o.businessId)))].filter((x) => ObjectId.isValid(x));
  const bizs = await d.collection("businesses").find({ _id: { $in: bizIds.map((x) => new ObjectId(x)) }, status: "approved" }).toArray();
  const byId = new Map(bizs.map((b) => [String(b._id), b]));
  return offers
    .filter((o) => {
      const b = byId.get(String(o.businessId));
      const capped = Number(o.redemptionCap) > 0 && Number(o.claimedCount) >= Number(o.redemptionCap);
      return b && (opts.held || (!capped && Number(b.walletBalanceCents ?? 0) >= Number(o.perRedemptionCents ?? 0)));
    })
    .map((o) => {
      const b = byId.get(String(o.businessId))!;
      const at = latLngOf(o.location) ?? latLngOf(b.location);
      return {
        id: String(o._id),
        title: String(o.title),
        deal: String(o.deal ?? ""),
        business: { id: String(b._id), name: String(b.name), verified: Boolean(b.verified) },
        neighborhood: String(o.neighborhood ?? b.neighborhood ?? ""),
        lat: at?.lat ?? null,
        lng: at?.lng ?? null,
        photo: adPhotoFor(String(b.bizType ?? b.category ?? "other"), [b.category], String(b.photoSeed ?? b._id), 800),
        km: distanceKm(from, at),
        left: Number(o.redemptionCap) > 0 ? Number(o.redemptionCap) - Number(o.claimedCount ?? 0) : null,
        validTo: new Date(o.validTo as Date).toISOString(),
      };
    })
    .sort((a, b) => (a.km ?? 99) - (b.km ?? 99));
}

/** The one perk worth mentioning next to a plan: the closest within walking distance, if any. */
export function perkNear(perks: Perk[], place: LatLng | null, maxKm = 1.5): (Perk & { m: number }) | null {
  let best: (Perk & { m: number }) | null = null;
  for (const p of perks) {
    const km = distanceKm(place, p.lat != null && p.lng != null ? { lat: p.lat, lng: p.lng } : null);
    if (km != null && km <= maxKm && (!best || km * 1000 < best.m)) best = { ...p, km, m: Math.round(km * 1000) };
  }
  return best;
}

/** Short, unambiguous code to show at the counter (no 0/O or 1/I), and not guessable from other codes. */
export function perkCode(): string {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => A[randomInt(A.length)]).join("");
}
