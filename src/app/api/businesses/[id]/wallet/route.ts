import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { recordTopup } from "@/lib/ledger";

// Top up the business ad wallet. Simulated payment now (sandbox);
// going live is a Razorpay/UPI credential swap behind pay.enabled, no rebuild.
export async function POST(req: Request, ctx: RouteContext<"/api/businesses/[id]/wallet">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const cols = await db();
  const b = await cols.businesses.findOne({ _id: new ObjectId(id) });
  if (!b) return fail("Not found", 404);
  if (b.ownerId?.toString() !== user._id!.toString()) return fail("Only the owner can top up", 403);

  const body = await req.json().catch(() => ({}));
  const amt = Math.round(Number(body.amountCents) || 0); // smallest unit (paise)
  if (amt < 50000) return fail("Minimum top-up is Rs 500");

  await cols.businesses.updateOne({ _id: b._id }, { $inc: { walletBalanceCents: amt } });
  // re-activate any offers that were paused on an empty wallet
  await cols.offers.updateMany({ businessId: b._id, status: "paused" }, { $set: { status: "active" } });
  const updated = await cols.businesses.findOne({ _id: b._id });
  await recordTopup(cols, b._id!, amt, updated?.walletBalanceCents ?? amt);
  return json({ ok: true, walletBalanceCents: updated?.walletBalanceCents ?? amt });
}
