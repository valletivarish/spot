import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { flagsFor, json, fail } from "@/lib/api";
import type { Ad, AdPlacement } from "@/lib/types";

const CTAS = ["Visit", "Claim offer", "Call", "WhatsApp"];
const PLACEMENTS: AdPlacement[] = ["feed", "banner", "moment"];

async function requireAdOwner(id: string) {
  const user = await getCurrentUser();
  const flags = await flagsFor(user);
  if (!flags["ads.enabled"]) return { err: fail("Not available", 404) };
  if (!ObjectId.isValid(id)) return { err: fail("Not found", 404) };
  const cols = await db();
  const biz = await cols.businesses.findOne({ _id: new ObjectId(id) });
  if (!biz) return { err: fail("Not found", 404) };
  if (!user || biz.ownerId?.toString() !== user._id!.toString()) return { err: fail("Only the owner can manage ads", 403) };
  return { cols, biz };
}

export async function GET(_req: Request, ctx: RouteContext<"/api/businesses/[id]/ads">) {
  const { id } = await ctx.params;
  const r = await requireAdOwner(id);
  if ("err" in r) return r.err;
  const ads = await r.cols.ads.find({ businessId: r.biz._id }).sort({ createdAt: -1 }).toArray();
  return json({
    ads: ads.map((a) => ({
      id: a._id!.toString(), headline: a.headline, status: a.status, placements: a.placements,
      pricing: a.pricing, rate: a.rateCents / 100, budget: a.budgetCents / 100, spent: a.spentCents / 100,
      impressions: a.impressions, clicks: a.clicks,
      ctr: a.impressions ? Math.round((a.clicks / a.impressions) * 1000) / 10 : 0,
      rejectionReason: a.rejectionReason,
    })),
  });
}

export async function POST(req: Request, ctx: RouteContext<"/api/businesses/[id]/ads">) {
  const { id } = await ctx.params;
  const r = await requireAdOwner(id);
  if ("err" in r) return r.err;
  const { cols, biz } = r;
  if (biz.status !== "approved") return fail("Your business must be approved before you can run ads", 403);

  const b = await req.json().catch(() => ({}));
  if (!String(b.headline ?? "").trim()) return fail("Add a headline");
  const placements = (Array.isArray(b.placements) ? b.placements : []).filter((p: string) => PLACEMENTS.includes(p as AdPlacement));
  const now = new Date();

  const ad: Ad = {
    _id: new ObjectId(),
    businessId: biz._id!,
    headline: String(b.headline).trim().slice(0, 80),
    body: String(b.body ?? "").trim().slice(0, 160) || undefined,
    ctaLabel: CTAS.includes(b.ctaLabel) ? b.ctaLabel : "Visit",
    ctaHref: `/business/${biz._id!.toString()}`,
    coverSeed: biz.photoSeed,
    city: biz.city,
    neighborhood: biz.neighborhood,
    radiusKm: Number(b.radiusKm) || 3,
    location: biz.location,
    interests: Array.isArray(b.interests) && b.interests.length ? b.interests : undefined,
    placements: placements.length ? placements : ["feed"],
    pricing: b.pricing === "cpm" ? "cpm" : "cpc",
    rateCents: Math.round((Number(b.rateRupees) || 5) * 100),
    budgetCents: Math.round((Number(b.budgetRupees) || 500) * 100),
    dailyCapCents: b.dailyCapRupees ? Math.round(Number(b.dailyCapRupees) * 100) : undefined,
    spentCents: 0,
    impressions: 0,
    clicks: 0,
    status: "pending", // reviewed before it goes live
    createdAt: now,
  };
  await cols.ads.insertOne(ad);
  return json({ id: ad._id!.toString(), status: ad.status }, { status: 201 });
}
