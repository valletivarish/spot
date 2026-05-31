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
  return json({
    business: {
      id: b._id!.toString(), name: b.name, category: b.category, neighborhood: b.neighborhood,
      city: b.city, verified: b.verified, photoSeed: b.photoSeed, subscriptionTier: b.subscriptionTier,
      claimed: !!b.ownerId, canClaim: !b.ownerId,
    },
    relatedCount: related.length,
  });
}

export async function POST(req: Request, ctx: RouteContext<"/api/businesses/[id]">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const cols = await db();
  await cols.businesses.updateOne({ _id: new ObjectId(id) }, { $set: { ownerId: user._id!, verified: true } });
  return json({ ok: true, claimed: true });
}
