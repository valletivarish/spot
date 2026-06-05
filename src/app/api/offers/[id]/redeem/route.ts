import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { recordWalkIn } from "@/lib/ledger";

// THE billing event: shop staff confirms the customer's one-time code.
// Marks the redemption, increments the offer, and debits the business wallet
// by the per-redemption fee. No redemption => no charge. Owner-only.
export async function POST(req: Request, ctx: RouteContext<"/api/offers/[id]/redeem">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const body = await req.json().catch(() => ({}));
  const code = String(body.code ?? "").trim().toUpperCase();
  if (!code) return fail("Enter the customer's code");

  const cols = await db();
  const offer = await cols.offers.findOne({ _id: new ObjectId(id) });
  if (!offer) return fail("Offer not found", 404);
  const biz = await cols.businesses.findOne({ _id: offer.businessId });
  if (!biz) return fail("Not found", 404);
  if (biz.ownerId?.toString() !== user._id!.toString()) return fail("Only the business can redeem", 403);

  const r = await cols.redemptions.findOne({ offerId: offer._id, code });
  if (!r) return fail("Invalid code");
  if (r.status === "redeemed") return fail("That code was already redeemed");
  if (offer.redeemedCount >= offer.redemptionCap) return fail("Redemption cap reached");
  if ((biz.walletBalanceCents ?? 0) < offer.perRedemptionCents) return fail("Wallet empty - top up to keep the offer live");

  // confirm + bill (guard against double-charge via the status filter)
  const upd = await cols.redemptions.updateOne(
    { _id: r._id, status: "claimed" },
    { $set: { status: "redeemed", redeemedAt: new Date() } }
  );
  if (upd.modifiedCount !== 1) return fail("That code was already redeemed");
  await cols.offers.updateOne({ _id: offer._id }, { $inc: { redeemedCount: 1 } });
  await cols.businesses.updateOne({ _id: biz._id }, { $inc: { walletBalanceCents: -offer.perRedemptionCents } });

  const updated = await cols.businesses.findOne({ _id: biz._id });
  // ledger + attribution: tie this rupee spend to the channel that drove the walk-in
  await recordWalkIn(cols, { biz, offer, redemption: { ...r, status: "redeemed" }, balanceAfterCents: updated?.walletBalanceCents ?? 0 });
  // auto-pause when the wallet can no longer cover a redemption
  if ((updated?.walletBalanceCents ?? 0) < offer.perRedemptionCents) {
    await cols.offers.updateOne({ _id: offer._id, status: "active" }, { $set: { status: "paused" } });
  }
  return json({ ok: true, charged: offer.perRedemptionCents / 100, walletBalanceCents: updated?.walletBalanceCents ?? 0 });
}
