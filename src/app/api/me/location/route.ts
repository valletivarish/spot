import { NextResponse } from "next/server";
import { ObjectId, type Db } from "mongodb";
import { getDb } from "@/lib/db";
import { clearLocated, getCurrentUser, setLocated } from "@/lib/session";
import { distanceKm, latLngOf, toPoint } from "@/lib/geo";
import { HOLD_HOURS, STRIKES, fixProblem, networkCountry, readFix, tooFast, type LocCode } from "@/lib/fix";
import { placeAt } from "@/lib/placeAt";
import { allow, tooMany } from "@/lib/rateLimit";

/** A location we don't believe. Tries within ten minutes count once; three in a day and the account rests, and our team sees it. */
async function strike(d: Db, userId: string, why: LocCode, now: Date): Promise<boolean> {
  const flags = d.collection("locationFlags");
  if (!(await flags.findOne({ userId, createdAt: { $gte: new Date(+now - 10 * 6e4) } }))) await flags.insertOne({ userId, why, createdAt: now });
  if ((await flags.countDocuments({ userId, createdAt: { $gte: new Date(+now - 864e5) } })) < STRIKES) return false;
  const r = await d.collection("users").updateOne({ _id: new ObjectId(userId), $or: [{ locationHoldUntil: { $exists: false } }, { locationHoldUntil: { $lte: now } }] }, { $set: { locationHoldUntil: new Date(+now + HOLD_HOURS * 36e5) } });
  if (r.modifiedCount) {
    await d.collection("reports").insertOne({ fromId: "spot", targetId: userId, reason: "fake location", status: "open", createdAt: now });
    await flags.deleteMany({ userId }); // after the rest, a clean start
  }
  return true;
}

/** Where you are, from the phone. The city and area are worked out here; names sent along are ignored, and there is no way to pick one. */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = String(me._id);
  const d = await getDb();
  const now = new Date();
  // a refused location also closes the app until a good one comes in
  const no = async (code: LocCode, status = 403) => {
    await clearLocated();
    return NextResponse.json({ error: code, code }, { status });
  };
  if (me.locationHoldUntil && new Date(me.locationHoldUntil) > now) return no("held", 423);
  // plenty for moving around; stops someone hopping about to see who is near where
  if (!(await allow(d, `location:${id}`, 60, 3600))) return tooMany("You've checked your location a lot. Try again in an hour.");
  const fix = readFix(await req.json().catch(() => null));
  if (!fix) return NextResponse.json({ error: "invalid", code: "invalid" satisfies LocCode }, { status: 400 });

  const country = networkCountry(req.headers);
  if (country && country !== "IN") return no("vpn");
  const bad = fixProblem(fix);
  if (bad === "coarse") return NextResponse.json({ error: bad, code: bad }, { status: 422 });
  const was = latLngOf(me.location);
  const from = was && me.locatedAt ? { ...was, at: new Date(me.locatedAt) } : null;
  const code = bad ?? (tooFast(from, fix, now) ? "jump" : null);
  if (code) return (await strike(d, id, code, now)) ? no("held", 423) : no(code);

  let place = await placeAt(d, fix);
  // the map didn't answer, but you've hardly moved: what we knew still holds
  if (!place && me.city && (distanceKm(was, fix) ?? 99) < 5) place = { city: me.city, neighborhood: me.neighborhood ?? "", state: me.state ?? "", country: "IN" };
  if (!place) return NextResponse.json({ error: "unnamed", code: "unnamed" satisfies LocCode }, { status: 503 });
  if (place.country && place.country !== "IN") return no("abroad");

  const { city, neighborhood, state } = place;
  await d.collection("users").updateOne({ _id: new ObjectId(id) }, { $set: { location: toPoint(fix), city, neighborhood, state, locatedAt: now }, $unset: { locationHoldUntil: "" } });
  await setLocated(id);
  return NextResponse.json({ ok: true, city, neighborhood, state, moved: city !== me.city });
}
