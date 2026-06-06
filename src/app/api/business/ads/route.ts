import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

async function myBusiness() {
  const me = await getCurrentUser();
  if (!me?._id) return { me: null, biz: null };
  const d = await getDb();
  const biz = await d.collection("businesses").findOne({ ownerId: new ObjectId(String(me._id)) });
  return { me, biz };
}

export async function GET() {
  const { me, biz } = await myBusiness();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!biz) return NextResponse.json({ error: "no business", hasBusiness: false }, { status: 200 });
  const d = await getDb();
  const ads = await d.collection("ads").find({ businessId: String(biz._id) }).sort({ createdAt: -1 }).toArray();
  return NextResponse.json({
    hasBusiness: true,
    business: { name: biz.name, walletBalanceCents: biz.walletBalanceCents ?? 0, city: biz.city ?? "", neighborhood: biz.neighborhood ?? "" },
    ads: ads.map((a) => ({
      id: String(a._id),
      headline: a.headline,
      status: a.status,
      rateCents: a.rateCents,
      budgetCents: a.budgetCents,
      spentCents: a.spentCents ?? 0,
      clicks: a.clicks ?? 0,
    })),
  });
}

export async function POST(req: Request) {
  const { me, biz } = await myBusiness();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!biz) return NextResponse.json({ error: "no business" }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  if (!b.headline || !String(b.headline).trim()) return NextResponse.json({ error: "headline required" }, { status: 400 });
  const d = await getDb();
  const doc = {
    businessId: String(biz._id),
    headline: String(b.headline).trim().slice(0, 80),
    body: String(b.body ?? "").slice(0, 160),
    ctaLabel: b.ctaLabel || "Learn more",
    ctaHref: b.ctaHref || "/",
    coverSeed: `${biz.name}-${Date.now()}`,
    city: b.targetCity ? biz.city : "", // local = your city, else everywhere
    neighborhood: b.targetCity ? biz.neighborhood : "",
    placements: ["feed"],
    pricing: "cpc",
    rateCents: Math.max(100, Math.min(5000, Number(b.rateCents) || 500)),
    budgetCents: Math.max(10000, Number(b.budgetCents) || 200000),
    spentCents: 0,
    impressions: 0,
    clicks: 0,
    status: "pending",
    createdAt: new Date(),
  };
  const r = await d.collection("ads").insertOne(doc);
  return NextResponse.json({ id: String(r.insertedId), status: "pending" });
}
