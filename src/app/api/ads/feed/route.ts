import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { adPhotoFor } from "@/lib/covers";
import { adHref } from "@/lib/adHref";
import { latLngOf } from "@/lib/geo";
import { rankAds, type AdTarget } from "@/lib/adTargeting";
import { DEFAULT_CATEGORIES } from "@/lib/config";

const LABEL = new Map((DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label]));
const label = (id: string) => LABEL.get(id) ?? id;

// The sponsored cards this person should see, best match first, each with the reason it's shown.
// ?ctx=<category> ranks ads about what's on screen (a box-cricket group) first; ?limit=N caps the list.
export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ ads: [] });
  const url = new URL(req.url);
  const ctx = (url.searchParams.get("ctx") ?? "").slice(0, 40);
  const limit = Math.min(8, Math.max(1, Number(url.searchParams.get("limit")) || 8));
  const d = await getDb();

  const raw = await d.collection("ads").find({ status: "active" }).toArray();
  const inBudget = raw.filter((a) => (a.spentCents ?? 0) + (a.rateCents ?? 0) <= (a.budgetCents ?? 0)); // room for one more click
  if (inBudget.length === 0) return NextResponse.json({ ads: [] });

  const bizIds = [...new Set(inBudget.map((a) => String(a.businessId)))].filter(ObjectId.isValid);
  const bizs = await d.collection("businesses").find({ _id: { $in: bizIds.map((b) => new ObjectId(b)) } }).toArray();
  const byId = new Map(bizs.map((b) => [String(b._id), b]));
  // a business that can't pay for the next click doesn't get shown
  const payable = inBudget.filter((a) => (byId.get(String(a.businessId))?.walletBalanceCents ?? 0) >= (a.rateCents ?? 0));

  const targets = payable.map((a) => {
    const biz = byId.get(String(a.businessId));
    const t: AdTarget & { doc: typeof a } = {
      id: String(a._id),
      reach: a.reach,
      city: a.city || undefined,
      location: latLngOf(a.location) ?? latLngOf(biz?.location),
      radiusKm: a.radiusKm,
      interests: a.interests,
      doc: a,
    };
    return t;
  });
  const ranked = rankAds(
    targets,
    {
      city: me.city || undefined,
      location: latLngOf(me.location),
      interests: me.interests ?? [],
      hidden: ((me as { hiddenAdIds?: unknown[] }).hiddenAdIds ?? []).map(String),
      context: ctx || undefined,
    },
    limit,
    Math.floor(Date.now() / 864e5),
    label,
  );

  const ads = ranked.map(({ ad: { doc: a }, m }) => {
    const biz = byId.get(String(a.businessId));
    return {
      id: String(a._id),
      headline: a.headline,
      body: a.body ?? "",
      ctaLabel: String(a.ctaLabel || "Learn more"),
      ctaHref: adHref(a, biz),
      cover: adPhotoFor(String(biz?.bizType ?? biz?.category ?? "other"), [...(Array.isArray(a.interests) ? a.interests : []), biz?.category], String(a.coverSeed ?? a._id), 720),
      business: { name: biz?.name ?? "A local business", verified: Boolean(biz?.verified) },
      local: m.reach === "nearby" || Boolean(a.city),
      reason: m.reason,
      reach: m.reach,
    };
  });
  return NextResponse.json({ ads });
}
