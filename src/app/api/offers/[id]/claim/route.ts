import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";

function genCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars
  let s = "";
  for (let i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
}

// A customer claims an offer and gets a one-time code. Free; never charges the customer.
export async function POST(_req: Request, ctx: RouteContext<"/api/offers/[id]/claim">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in to claim", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const cols = await db();
  const offer = await cols.offers.findOne({ _id: new ObjectId(id) });
  if (!offer || offer.status !== "active") return fail("This offer isn't available right now", 404);
  if (offer.redeemedCount >= offer.redemptionCap) return fail("This offer is fully claimed");

  // one active claim per user per offer
  const existing = await cols.redemptions.findOne({ offerId: offer._id, userId: user._id });
  if (existing) return json({ code: existing.code, status: existing.status, already: true });

  const code = genCode();
  await cols.redemptions.insertOne({
    offerId: offer._id!, businessId: offer.businessId, userId: user._id!,
    code, status: "claimed", claimedAt: new Date(),
  });
  await cols.offers.updateOne({ _id: offer._id }, { $inc: { claimedCount: 1 } });
  return json({ code, status: "claimed" }, { status: 201 });
}
