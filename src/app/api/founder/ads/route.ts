import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { adHref } from "@/lib/adHref";

// each move only works from the status it makes sense in, so a stale screen can't bring a rejected ad back
const MOVES = new Map([
  ["approve", { from: "pending", to: "active" }],
  ["reject", { from: "pending", to: "rejected" }],
  ["pause", { from: "active", to: "paused" }],
  ["resume", { from: "paused", to: "active" }],
]);

async function requireFounder() {
  const me = await getCurrentUser();
  if (!me?._id || !(me.roles ?? []).includes("founder")) return null;
  return me;
}

export async function GET() {
  const me = await requireFounder();
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const d = await getDb();
  const ads = await d.collection("ads").find({}).sort({ createdAt: -1 }).toArray();
  const bizIds = [...new Set(ads.map((a) => cleanId(a.businessId)))].filter((x) => x !== null);
  const bizs = await d.collection("businesses").find({ _id: { $in: bizIds.map((b) => new ObjectId(b)) } }).toArray();
  const byId = new Map(bizs.map((b) => [String(b._id), b]));
  return NextResponse.json({
    ads: ads.map((a) => ({
      id: String(a._id),
      headline: a.headline,
      body: a.body ?? "",
      ctaLabel: String(a.ctaLabel || "Learn more"),
      ctaHref: adHref(a, byId.get(String(a.businessId))), // where a tap really goes
      status: a.status,
      rateCents: a.rateCents,
      budgetCents: a.budgetCents,
      spentCents: a.spentCents ?? 0,
      clicks: a.clicks ?? 0,
      city: a.city || "Everywhere",
      neighborhood: a.neighborhood || "",
      business: byId.get(String(a.businessId))?.name ?? "A business",
      businessId: String(a.businessId),
      walletBalanceCents: Number(byId.get(String(a.businessId))?.walletBalanceCents ?? 0),
    })),
    // every approved business, so one with no ads yet can still be credited
    businesses: (await d.collection("businesses").find({ status: "approved" }, { projection: { name: 1, walletBalanceCents: 1 } }).sort({ name: 1 }).limit(300).toArray()).map((b) => ({ id: String(b._id), name: String(b.name), walletBalanceCents: Number(b.walletBalanceCents ?? 0) })),
  });
}

export async function POST(req: Request) {
  const me = await requireFounder();
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const b = (await req.json().catch(() => null)) ?? {};
  const adId = cleanId(b.adId), action = b.action;
  if (!adId) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const move = MOVES.get(action);
  if (!move) return NextResponse.json({ error: "bad action" }, { status: 400 });
  const d = await getDb();
  const r = await d.collection("ads").updateOne(
    { _id: new ObjectId(adId), status: move.from },
    { $set: { status: move.to, reviewedAt: new Date(), reviewedBy: String(me._id) } }
  );
  if (!r.matchedCount) return NextResponse.json({ error: "This ad has changed since you opened it" }, { status: 409 });
  await d.collection("audit").insertOne({ kind: "ad_review", adId, action, by: String(me._id), at: new Date() });
  return NextResponse.json({ ok: true, status: move.to });
}
