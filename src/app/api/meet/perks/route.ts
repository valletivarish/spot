import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { latLngOf, neighborhoodByName } from "@/lib/geo";
import { livePerks, perkNear } from "@/lib/perks";

/**
 * GET              every live perk in your city, nearest first (for the map)
 * GET ?forPlans=1  at most one perk, next to the soonest plan you're going to in the next
 *                  3 days, for Home. Nothing at all if no perk is that close.
 */
export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const myId = String(me._id);
  const here =
    latLngOf((me as { location?: unknown }).location) ??
    (() => {
      const n = neighborhoodByName(me.neighborhood as string | undefined);
      return n ? { lng: n.center[0], lat: n.center[1] } : null;
    })();
  const perks = await livePerks(d, (me.city as string) ?? "", here);

  if (!new URL(req.url).searchParams.get("forPlans")) return NextResponse.json({ perks });

  const now = Date.now();
  const mine = await d
    .collection("activities")
    .find(
      { startAt: { $gte: new Date(now - 3600e3), $lte: new Date(now + 3 * 864e5) }, status: { $ne: "cancelled" }, rsvps: { $elemMatch: { userId: myId, status: "in" } } },
      { projection: { title: 1, startAt: 1, location: 1, venueName: 1 } },
    )
    .sort({ startAt: 1 })
    .limit(5)
    .toArray();
  for (const a of mine) {
    const p = perkNear(perks, latLngOf(a.location));
    if (p)
      return NextResponse.json({
        perk: p,
        plan: { id: String(a._id), title: String(a.title), venue: String(a.venueName ?? ""), startAt: new Date(a.startAt as Date).toISOString() },
      });
  }
  return NextResponse.json({ perk: null });
}

