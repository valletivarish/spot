import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { targetProblem, type Reach } from "@/lib/adTargeting";
import { checkAd } from "@/lib/advertise";
import { DEFAULT_CATEGORIES } from "@/lib/config";

const CATEGORY_IDS = (DEFAULT_CATEGORIES as { id: string }[]).map((c) => c.id);

async function myBusiness() {
  const me = await getCurrentUser();
  if (!me?._id) return { me: null, biz: null };
  const d = await getDb();
  const biz = await d.collection("businesses").findOne({ ownerId: new ObjectId(String(me._id)), status: "approved" });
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
    business: { name: biz.name, walletBalanceCents: biz.walletBalanceCents ?? 0, city: biz.city ?? "", neighborhood: biz.neighborhood ?? "", hasLocation: !!biz.location },
    ads: ads.map((a) => ({
      id: String(a._id),
      headline: a.headline,
      status: a.status,
      rateCents: a.rateCents,
      budgetCents: a.budgetCents,
      spentCents: a.spentCents ?? 0,
      clicks: a.clicks ?? 0,
      reach: a.reach ?? "everyone",
    })),
  });
}

export async function POST(req: Request) {
  const { me, biz } = await myBusiness();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!biz) return NextResponse.json({ error: "no business" }, { status: 403 });
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const { ad, problem: adProblem } = checkAd(b);
  if (adProblem) return NextResponse.json({ error: adProblem }, { status: 400 });
  const problem = targetProblem({ reach: b.reach, radiusKm: b.radiusKm, interests: b.interests, hasLocation: !!biz.location }, CATEGORY_IDS);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  const reach = b.reach as Reach;
  const d = await getDb();
  const doc = {
    businessId: String(biz._id),
    ...ad,
    coverSeed: `${biz.name}-${Date.now()}`,
    // who sees it: people within radiusKm of the business, people into these interests (in its city), or everyone
    reach,
    location: reach === "nearby" ? biz.location : undefined,
    radiusKm: reach === "nearby" ? Number(b.radiusKm) : undefined,
    interests: reach === "interest" ? (b.interests as string[]) : [],
    city: reach === "everyone" && !b.allIndia ? biz.city ?? "" : reach === "interest" ? biz.city ?? "" : "",
    placements: ["feed"],
    pricing: "cpc",
    spentCents: 0,
    impressions: 0,
    clicks: 0,
    status: "pending",
    createdAt: new Date(),
  };
  const r = await d.collection("ads").insertOne(doc);
  return NextResponse.json({ id: String(r.insertedId), status: "pending" });
}
