import { NextResponse } from "next/server";
import { MongoServerError, ObjectId, type Collection } from "mongodb";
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
  const now = new Date();
  // Claim the click before taking money. The id is the same for this person, ad and day, so of several
  // taps at once only one gets through.
  const events = d.collection("adEvents") as unknown as Collection<{ _id: string } & Record<string, unknown>>;
  const claim = `click:${id}:${me._id}:${now.toISOString().slice(0, 10)}`;
  try {
    await events.insertOne({ _id: claim, adId: id, businessId: String(ad.businessId), userId: String(me._id), type: "click", costCents: cost, placement: "feed", createdAt: now });
  } catch (e) {
    if (e instanceof MongoServerError && e.code === 11000) return NextResponse.json(href);
    throw e;
  }
  // take the money atomically, and only if it's there, so two clicks at once can't both bill one balance
  const paid = await d.collection("businesses").findOneAndUpdate(
    { _id: new ObjectId(String(ad.businessId)), walletBalanceCents: { $gte: cost } },
    { $inc: { walletBalanceCents: -cost } },
    { returnDocument: "after" },
  );
  if (!paid) {
    await events.deleteOne({ _id: claim });
    await d.collection("ads").updateOne({ _id: new ObjectId(id) }, { $set: { status: "paused" } });
    return NextResponse.json(href);
  }
  const balanceAfter = Number(paid.walletBalanceCents ?? 0);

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
