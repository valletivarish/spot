import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { flagsFor, json } from "@/lib/api";
import { distanceKm } from "@/lib/utils";
import type { AdPlacement } from "@/lib/types";

// The consumer ad feed: active ads near the viewer that still have budget + a
// business wallet that can pay. A user only ever sees an ad inside its target.
export async function GET(req: Request) {
  const user = await getCurrentUser();
  const flags = await flagsFor(user);
  if (!flags["ads.enabled"]) return json({ ads: [], enabled: false });

  const q = new URL(req.url).searchParams;
  const placement = (q.get("placement") ?? "feed") as AdPlacement;
  const cols = await db();
  const docs = await cols.ads.find({ status: "active", placements: placement }).limit(50).toArray();
  if (!docs.length) return json({ ads: [], enabled: true });

  const biz = await cols.businesses.find({ _id: { $in: docs.map((a) => a.businessId) } }).toArray();
  const bizMap = new Map(biz.map((b) => [b._id!.toString(), b]));

  const lng = q.get("lng"), lat = q.get("lat");
  const vloc: [number, number] | null = lng && lat ? [Number(lng), Number(lat)] : (user?.location?.coordinates as [number, number] | undefined) ?? null;
  const viewerCity = q.get("city") || user?.city;
  const interests = new Set(user?.interests ?? []);

  const ads = docs
    .filter((a) => a.spentCents + a.rateCents <= a.budgetCents)
    .filter((a) => (bizMap.get(a.businessId.toString())?.walletBalanceCents ?? 0) >= a.rateCents)
    .filter((a) => !viewerCity || a.city === viewerCity)
    .map((a) => {
      const b = bizMap.get(a.businessId.toString());
      const dist = vloc && a.location ? distanceKm(vloc, a.location.coordinates as [number, number]) : undefined;
      const interestMatch = (a.interests ?? []).some((i) => interests.has(i));
      return {
        id: a._id!.toString(), businessId: a.businessId.toString(), businessName: b?.name ?? "A local spot",
        headline: a.headline, body: a.body, ctaLabel: a.ctaLabel, ctaHref: a.ctaHref, coverSeed: a.coverSeed,
        neighborhood: a.neighborhood, distanceKm: dist, radiusKm: a.radiusKm ?? 3, interestMatch,
      };
    })
    .filter((a) => a.distanceKm == null || a.distanceKm <= a.radiusKm + 0.0001)
    .sort((a, b) => Number(b.interestMatch) - Number(a.interestMatch) || (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));

  return json({ ads, enabled: true });
}
