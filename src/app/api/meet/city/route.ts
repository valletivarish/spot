import { OPEN_TO_ALL } from "@/lib/audience";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cityPulse } from "@/lib/cityLaunch";
import { cityRank } from "@/lib/cityRank";

// Your city on Spot: how many people, how many plans in the next two weeks, and your place in line.
export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const city = me.city ?? "";
  if (!city) return NextResponse.json(cityPulse("", 0, 0, 0));
  const d = await getDb();
  const now = new Date();
  const [people, plansSoon, rank] = await Promise.all([
    d.collection("users").countDocuments({ city }),
    d.collection("activities").countDocuments({ city, ...OPEN_TO_ALL, startAt: { $gte: now, $lte: new Date(+now + 14 * 864e5) } }),
    cityRank(d, me),
  ]);
  return NextResponse.json(cityPulse(city, people, plansSoon, rank));
}
