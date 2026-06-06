import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

// One geo-matched, in-budget sponsored card for the signed-in user's city.
export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ ad: null });
  const d = await getDb();
  const city = me.city ?? "";

  const ads = await d.collection("ads").find({ status: "active" }).toArray();
  const eligible = ads.filter((a) => {
    const inBudget = (a.spentCents ?? 0) < (a.budgetCents ?? 0);
    const geo = !a.city || a.city === city; // no city = national/everywhere
    return inBudget && geo;
  });
  if (eligible.length === 0) return NextResponse.json({ ad: null });

  // rotate deterministically by user so it is stable per session, varied per user
  const pick = eligible[Math.abs(hash(String(me._id))) % eligible.length];
  const biz = await d.collection("businesses").findOne({ _id: new ObjectId(String(pick.businessId)) });

  // wallet must cover at least one click
  if ((biz?.walletBalanceCents ?? 0) < (pick.rateCents ?? 0)) return NextResponse.json({ ad: null });

  return NextResponse.json({
    ad: {
      id: String(pick._id),
      headline: pick.headline,
      body: pick.body ?? "",
      ctaLabel: pick.ctaLabel ?? "Learn more",
      ctaHref: pick.ctaHref ?? "/",
      cover: `https://picsum.photos/seed/${encodeURIComponent(pick.coverSeed ?? "ad")}/640/320`,
      business: { name: biz?.name ?? "A local business", verified: Boolean(biz?.verified) },
    },
  });
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
  return h;
}
