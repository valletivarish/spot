import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { flagsFor, json, fail } from "@/lib/api";
import { distanceKm } from "@/lib/utils";

// GET: active offers near the viewer (interest-matched first, then nearest).
// Only offers whose business wallet can still pay are shown.
export async function GET(req: Request) {
  const user = await getCurrentUser();
  const flags = await flagsFor(user);
  if (!flags["biz.profiles"]) return json({ offers: [], enabled: false });

  const q = new URL(req.url).searchParams;
  const cols = await db();
  const now = new Date();
  const docs = await cols.offers
    .find({ status: "active", validFrom: { $lte: now }, validTo: { $gte: now } })
    .limit(60)
    .toArray();
  if (!docs.length) return json({ offers: [], enabled: true });

  const biz = await cols.businesses.find({ _id: { $in: docs.map((o) => o.businessId) } }).toArray();
  const bizMap = new Map(biz.map((b) => [b._id!.toString(), b]));

  const lng = q.get("lng"), lat = q.get("lat");
  const viewerLoc: [number, number] | null =
    lng && lat ? [Number(lng), Number(lat)] : (user?.location?.coordinates as [number, number] | undefined) ?? null;
  const interests = new Set(user?.interests ?? []);
  const viewerCity = q.get("city") || user?.city;

  const offers = docs
    .filter((o) => o.redeemedCount < o.redemptionCap)
    .filter((o) => {
      const b = bizMap.get(o.businessId.toString());
      return b && (b.walletBalanceCents ?? 0) >= o.perRedemptionCents; // wallet can still pay
    })
    .filter((o) => !viewerCity || o.city === viewerCity) // city proxy when no coords
    .map((o) => {
      const b = bizMap.get(o.businessId.toString());
      const dist = viewerLoc && o.location ? distanceKm(viewerLoc, o.location.coordinates as [number, number]) : undefined;
      return {
        id: o._id!.toString(),
        businessId: o.businessId.toString(),
        businessName: b?.name ?? "A local spot",
        title: o.title,
        deal: o.deal,
        category: o.category,
        neighborhood: o.neighborhood,
        radiusKm: o.radiusKm,
        distanceKm: dist,
        perRedemption: Math.round(o.perRedemptionCents) / 100,
        interestMatch: interests.has(o.category),
      };
    })
    .filter((o) => o.distanceKm == null || o.distanceKm <= o.radiusKm + 0.0001)
    .sort((a, b) => Number(b.interestMatch) - Number(a.interestMatch) || (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));

  return json({ offers, enabled: true });
}

// POST: a business owner creates a time-boxed offer (free; money enters at wallet top-up).
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const flags = await flagsFor(user);
  if (!flags["biz.profiles"]) return fail("Not available", 404);

  const b = await req.json().catch(() => ({}));
  if (!b.businessId || !ObjectId.isValid(b.businessId)) return fail("Missing business");
  if (!b.title || !b.deal) return fail("Add an offer title and the deal");

  const cols = await db();
  const biz = await cols.businesses.findOne({ _id: new ObjectId(b.businessId) });
  if (!biz) return fail("Business not found", 404);
  if (biz.ownerId?.toString() !== user._id!.toString()) return fail("Only the owner can create offers", 403);
  if (biz.status !== "approved") return fail("Your business is still under review. You can post offers once it is approved.", 403);

  const now = new Date();
  const offer = {
    _id: new ObjectId(),
    businessId: biz._id!,
    title: String(b.title).trim(),
    deal: String(b.deal).trim(),
    category: biz.category,
    neighborhood: biz.neighborhood,
    city: biz.city,
    location: biz.location,
    radiusKm: Number(b.radiusKm) || 3,
    perRedemptionCents: Math.round((Number(b.perRedemptionRupees) || 20) * 100),
    validFrom: now,
    validTo: new Date(now.getTime() + (Number(b.validDays) || 7) * 86400e3),
    redemptionCap: Number(b.redemptionCap) || 100,
    claimedCount: 0,
    redeemedCount: 0,
    status: "active" as const,
    createdAt: now,
  };
  await cols.offers.insertOne(offer);
  return json({ id: offer._id.toString() }, { status: 201 });
}
