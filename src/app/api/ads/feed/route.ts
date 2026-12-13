import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { businessPhotoFor } from "@/lib/covers";
import { adHref } from "@/lib/adHref";

// All geo-matched, in-budget sponsored cards for the user's city. The feed
// interleaves and rotates through these so no single ad dominates.
export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ ads: [] });
  const d = await getDb();
  const city = me.city ?? "";

  const raw = await d.collection("ads").find({ status: "active" }).toArray();
  const eligible = raw.filter((a) => (a.spentCents ?? 0) < (a.budgetCents ?? 0) && (!a.city || a.city === city) && (!a.neighborhood || a.neighborhood === me.neighborhood));
  if (eligible.length === 0) return NextResponse.json({ ads: [] });

  const bizIds = [...new Set(eligible.map((a) => String(a.businessId)))];
  const bizs = await d.collection("businesses").find({ _id: { $in: bizIds.map((b) => new ObjectId(b)) } }).toArray();
  const byId = new Map(bizs.map((b) => [String(b._id), b]));

  const ads = eligible
    .filter((a) => (byId.get(String(a.businessId))?.walletBalanceCents ?? 0) >= (a.rateCents ?? 0))
    .map((a) => {
      const biz = byId.get(String(a.businessId));
      return {
        id: String(a._id),
        headline: a.headline,
        body: a.body ?? "",
        ctaLabel: a.ctaLabel ?? "Learn more",
        ctaHref: adHref(a, biz),
        cover: businessPhotoFor(String(biz?.bizType ?? biz?.category ?? "other"), String(a.coverSeed ?? a._id), 1200),
        business: { name: biz?.name ?? "A local business", verified: Boolean(biz?.verified) },
        local: Boolean(a.city),
      };
    })
    .slice(0, 8);

  return NextResponse.json({ ads });
}
