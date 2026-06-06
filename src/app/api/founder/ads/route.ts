import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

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
  const bizIds = [...new Set(ads.map((a) => String(a.businessId)))];
  const bizs = await d.collection("businesses").find({ _id: { $in: bizIds.map((b) => new ObjectId(b)) } }).toArray();
  const byId = new Map(bizs.map((b) => [String(b._id), b]));
  return NextResponse.json({
    ads: ads.map((a) => ({
      id: String(a._id),
      headline: a.headline,
      body: a.body ?? "",
      status: a.status,
      rateCents: a.rateCents,
      budgetCents: a.budgetCents,
      spentCents: a.spentCents ?? 0,
      clicks: a.clicks ?? 0,
      city: a.city || "Everywhere",
      neighborhood: a.neighborhood || "",
      business: byId.get(String(a.businessId))?.name ?? "A business",
    })),
  });
}

export async function POST(req: Request) {
  const me = await requireFounder();
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { adId, action } = await req.json().catch(() => ({}));
  if (!adId || !ObjectId.isValid(adId)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const map: Record<string, string> = { approve: "active", reject: "rejected", pause: "paused", resume: "active" };
  const status = map[action];
  if (!status) return NextResponse.json({ error: "bad action" }, { status: 400 });
  const d = await getDb();
  await d.collection("ads").updateOne(
    { _id: new ObjectId(adId) },
    { $set: { status, reviewedAt: new Date(), reviewedBy: String(me._id) } }
  );
  await d.collection("audit").insertOne({ kind: "ad_review", adId, action, by: String(me._id), at: new Date() });
  return NextResponse.json({ ok: true, status });
}
