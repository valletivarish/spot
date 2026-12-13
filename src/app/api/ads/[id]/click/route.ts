import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { adHref } from "@/lib/adHref";

// A click bills the business wallet (CPC). Diners never pay. Auto-pauses the ad
// when the wallet or the budget runs out. Only a signed-in person's first click on a live ad
// in a day bills; repeats still open the link but cost the business nothing.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const ad = await d.collection("ads").findOne({ _id: new ObjectId(id) });
  if (!ad) return NextResponse.json({ error: "not found" }, { status: 404 });
  const biz = await d.collection("businesses").findOne({ _id: new ObjectId(String(ad.businessId)) });
  const href = { ok: true, ctaHref: adHref(ad, biz) };
  if (ad.status !== "active") return NextResponse.json(href);
  const dayAgo = new Date(Date.now() - 864e5);
  if (await d.collection("adEvents").findOne({ adId: id, userId: String(me._id), type: "click", createdAt: { $gte: dayAgo } }, { projection: { _id: 1 } }))
    return NextResponse.json(href);
  const cost = ad.rateCents ?? 0;
  const balanceAfter = Math.max(0, (biz?.walletBalanceCents ?? 0) - cost);
  const now = new Date();

  await d.collection("adEvents").insertOne({
    adId: id,
    businessId: String(ad.businessId),
    userId: String(me._id),
    type: "click",
    costCents: cost,
    placement: "feed",
    createdAt: now,
  });
  await d.collection("businesses").updateOne({ _id: new ObjectId(String(ad.businessId)) }, { $set: { walletBalanceCents: balanceAfter } });
  await d.collection("walletTransactions").insertOne({
    businessId: String(ad.businessId),
    kind: "debit_ad",
    amountCents: cost,
    balanceAfterCents: balanceAfter,
    sourceChannel: "ad",
    adId: id,
    createdAt: now,
  });

  const newSpent = (ad.spentCents ?? 0) + cost;
  const exhausted = balanceAfter < cost || newSpent >= (ad.budgetCents ?? 0);
  await d.collection("ads").updateOne(
    { _id: new ObjectId(id) },
    { $inc: { spentCents: cost, clicks: 1 }, ...(exhausted ? { $set: { status: "paused" } } : {}) }
  );

  return NextResponse.json(href);
}
