import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { flagsFor, json, fail } from "@/lib/api";

// Records an impression or click on an ad. A click is the billing event (CPC):
// it debits the business wallet by the per-click rate and auto-pauses the ad when
// the budget or wallet runs out. No click, no charge.
export async function POST(req: Request, ctx: RouteContext<"/api/ads/[id]/event">) {
  const user = await getCurrentUser();
  const flags = await flagsFor(user);
  if (!flags["ads.enabled"]) return fail("Not available", 404);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const type = (await req.json().catch(() => ({})))?.type;
  if (type !== "impression" && type !== "click") return fail("Unknown event");

  const cols = await db();
  const ad = await cols.ads.findOne({ _id: new ObjectId(id) });
  if (!ad || ad.status !== "active") return json({ ok: true });
  const now = new Date();

  if (type === "impression") {
    await cols.ads.updateOne({ _id: ad._id }, { $inc: { impressions: 1 } });
    await cols.adEvents.insertOne({ _id: new ObjectId(), adId: ad._id!, businessId: ad.businessId, userId: user?._id, type: "impression", costCents: 0, createdAt: now });
    return json({ ok: true });
  }

  // click -> CPC billing
  const biz = await cols.businesses.findOne({ _id: ad.businessId });
  const cost = ad.rateCents;
  const balance = biz?.walletBalanceCents ?? 0;
  if (balance < cost || ad.spentCents + cost > ad.budgetCents) {
    await cols.ads.updateOne({ _id: ad._id, status: "active" }, { $set: { status: "paused" } });
    return json({ ok: true, href: ad.ctaHref });
  }
  await cols.ads.updateOne({ _id: ad._id }, { $inc: { clicks: 1, spentCents: cost } });
  await cols.businesses.updateOne({ _id: ad.businessId }, { $inc: { walletBalanceCents: -cost } });
  await cols.adEvents.insertOne({ _id: new ObjectId(), adId: ad._id!, businessId: ad.businessId, userId: user?._id, type: "click", costCents: cost, createdAt: now });
  await cols.walletTransactions.insertOne({
    _id: new ObjectId(), businessId: ad.businessId, kind: "debit_walkin",
    amountCents: -cost, balanceAfterCents: balance - cost, sourceChannel: "ad", createdAt: now,
  });
  // auto-pause if this click exhausted the budget or wallet
  if (ad.spentCents + cost * 2 > ad.budgetCents || balance - cost < cost) {
    await cols.ads.updateOne({ _id: ad._id, status: "active" }, { $set: { status: "paused" } });
  }
  return json({ ok: true, href: ad.ctaHref });
}
