import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { flagsFor, json, fail } from "@/lib/api";

export async function GET(_req: Request, ctx: RouteContext<"/api/businesses/[id]">) {
  const user = await getCurrentUser();
  const flags = await flagsFor(user);
  if (!flags["biz.profiles"]) return fail("Not available", 404);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const cols = await db();
  const b = await cols.businesses.findOne({ _id: new ObjectId(id) });
  if (!b) return fail("Not found", 404);
  // related activities at this venue's neighborhood + category
  const related = await cols.activities
    .find({ category: b.category, neighborhood: b.neighborhood, startAt: { $gte: new Date() }, status: "active" })
    .limit(3).toArray();

  const isOwner = !!user && b.ownerId?.toString() === user._id!.toString();
  // owner sees all their offers; customers see active ones they can claim
  const offerDocs = isOwner
    ? await cols.offers.find({ businessId: b._id }).sort({ createdAt: -1 }).toArray()
    : await cols.offers.find({ businessId: b._id, status: "active", validTo: { $gte: new Date() } }).sort({ createdAt: -1 }).toArray();

  return json({
    business: {
      id: b._id!.toString(), name: b.name, category: b.category, bizType: b.bizType, neighborhood: b.neighborhood,
      city: b.city, verified: b.verified, photoSeed: b.photoSeed, status: b.status,
      claimed: !!b.ownerId, canClaim: !b.ownerId, isOwner,
      rejectionReason: isOwner ? b.rejectionReason : undefined,
      walletBalanceCents: isOwner ? (b.walletBalanceCents ?? 0) : undefined,
    },
    relatedCount: related.length,
    offers: offerDocs.map((o) => ({
      id: o._id!.toString(), title: o.title, deal: o.deal, status: o.status,
      claimedCount: o.claimedCount, redeemedCount: o.redeemedCount, redemptionCap: o.redemptionCap,
      perRedemption: Math.round(o.perRedemptionCents) / 100,
      validTo: o.validTo,
    })),
  });
}

// Claim an existing (unclaimed) listing. Like registration, a claim is created in
// "pending" state and must be approved by a founder before it can spend or go live.
export async function POST(req: Request, ctx: RouteContext<"/api/businesses/[id]">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const cols = await db();
  const b = await cols.businesses.findOne({ _id: new ObjectId(id) });
  if (!b) return fail("Not found", 404);
  if (b.ownerId) return fail("This business is already claimed", 409);
  await cols.businesses.updateOne(
    { _id: b._id },
    { $set: { ownerId: user._id!, verified: false, status: "pending", appliedAt: new Date() } }
  );
  await cols.users.updateOne({ _id: user._id! }, { $addToSet: { roles: "business" } });
  return json({ ok: true, claimed: true, status: "pending" });
}


export async function PATCH(req: Request, ctx: RouteContext<"/api/businesses/[id]">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const cols = await db();
  const b = await cols.businesses.findOne({ _id: new ObjectId(id) });
  if (!b) return fail("Not found", 404);
  if (b.ownerId?.toString() !== user._id!.toString()) return fail("Only the owner can manage this listing", 403);

  const body = await req.json().catch(() => ({}));
  // Resubmit a rejected business for review (clears the rejection, back to pending).
  if (body.action === "resubmit") {
    if (b.status !== "rejected") return fail("This business is not awaiting changes");
    await cols.businesses.updateOne({ _id: b._id }, { $set: { status: "pending", appliedAt: new Date() }, $unset: { rejectionReason: "" } });
    return json({ ok: true, status: "pending" });
  }

  const set: Record<string, unknown> = {};
  if (["free", "pro", "premium"].includes(body.subscriptionTier)) set.subscriptionTier = body.subscriptionTier;
  if (typeof body.name === "string" && body.name.trim()) set.name = body.name.trim();
  if (Object.keys(set).length) await cols.businesses.updateOne({ _id: b._id }, { $set: set });
  return json({ ok: true, subscriptionTier: (set.subscriptionTier as string) ?? b.subscriptionTier });
}
