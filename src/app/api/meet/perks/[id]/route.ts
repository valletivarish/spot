import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { latLngOf } from "@/lib/geo";
import { livePerks, perkCode } from "@/lib/perks";

/** One perk, plus your code if you already got one. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const mine = await d.collection("redemptions").findOne({ offerId: new ObjectId(id), userId: new ObjectId(String(me._id)) });
  // with a code in hand you still see the perk after it fills up or ends, so you can show the code
  const [perk] = await livePerks(d, "", latLngOf((me as { location?: unknown }).location), { id, held: Boolean(mine) });
  if (!perk && !mine) return NextResponse.json({ error: "This perk has ended" }, { status: 404 });
  return NextResponse.json({ perk: perk ?? null, code: mine?.code ?? null, status: mine?.status ?? null });
}

/** Get a code for a perk: one per person per perk; the business is charged only when staff redeem it. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const userId = new ObjectId(String(me._id));
  const offerId = new ObjectId(id);
  const existing = await d.collection("redemptions").findOne({ offerId, userId });
  if (existing) return NextResponse.json({ code: existing.code, status: existing.status });
  const [perk] = await livePerks(d, "", null, { id });
  if (!perk) return NextResponse.json({ error: "This perk has ended" }, { status: 409 });
  // claim a slot only while under the cap, so two last-second claims can't both pass
  const offer = await d.collection("offers").findOneAndUpdate(
    { _id: offerId, status: "active", $expr: { $or: [{ $lte: ["$redemptionCap", 0] }, { $lt: ["$claimedCount", "$redemptionCap"] }] } },
    { $inc: { claimedCount: 1 } },
  );
  if (!offer) return NextResponse.json({ error: "All the codes for this perk are taken" }, { status: 409 });
  // codes are unique across everyone: a clash with someone else's code gets a new code, a double tap by this person gets their first one
  for (let tries = 0; tries < 8; tries++) {
    const code = perkCode();
    try {
      await d.collection("redemptions").insertOne({ offerId, businessId: offer.businessId, userId, code, status: "claimed", sourceChannel: "spot", claimedAt: new Date() });
      return NextResponse.json({ code, status: "claimed" });
    } catch (e) {
      if ((e as { code?: number }).code !== 11000) throw e;
      if ((e as { keyPattern?: Record<string, number> }).keyPattern?.code && !(await d.collection("redemptions").findOne({ offerId, userId }, { projection: { _id: 1 } }))) continue;
      // a double tap: the other request already got this person a code (one per person per perk)
      await d.collection("offers").updateOne({ _id: offerId }, { $inc: { claimedCount: -1 } });
      const won = await d.collection("redemptions").findOne({ offerId, userId });
      return NextResponse.json({ code: won?.code ?? null, status: won?.status ?? "claimed" });
    }
  }
  await d.collection("offers").updateOne({ _id: offerId }, { $inc: { claimedCount: -1 } });
  return NextResponse.json({ error: "Couldn't get a code just now. Try again" }, { status: 503 });
}
