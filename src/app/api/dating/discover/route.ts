import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { notify } from "@/lib/notify";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { hashString, seekingOf, wants, ageRangeOf } from "@/lib/utils";
import { portraitFor } from "@/lib/photos";
import { YOUR_TURN_LIMIT, yourTurnFor } from "@/lib/dating";

const CAT_LABEL: Record<string, string> = Object.fromEntries(
  (DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label])
);
const pretty = (id: string) =>
  CAT_LABEL[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

function haversineKm(a?: { lat: number; lng: number }, b?: { lat: number; lng: number }) {
  if (!a || !b) return null;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(s)) * 10) / 10;
}

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const d = await getDb();
  const passedSet = new Set((me.passedIds ?? []).map((x) => String(x)));
  const blockedSet = new Set((me.blockedIds ?? []).map((x) => String(x)));
  const myId = String(me._id);
  // people I've already liked or matched with don't come round again
  const [myLikes, myMatches] = await Promise.all([
    d.collection("datingLikes").find({ fromId: myId }, { projection: { toId: 1 } }).toArray(),
    d.collection("datingMatches").find({ pair: myId }, { projection: { pair: 1 } }).toArray(),
  ]);
  const doneSet = new Set([...myLikes.map((l) => String(l.toId)), ...myMatches.flatMap((m) => (m.pair as string[]).map(String))]);

  // Everyone in the city is a candidate; dating is a lens over the same people graph.
  // Both sides have to want each other: I see people of the gender I seek, who seek mine.
  const seeking = seekingOf(me);
  const genderFilter =
    seeking === "women" ? { gender: "female" } : seeking === "men" ? { gender: "male" } : {};

  const [ageLo, ageHi] = ageRangeOf(me);
  const myCity = (me.city as string | undefined) ?? "";
  const cityOnly = me.datingScope === "city" && myCity;

  const rawDocs = await d
    .collection("users")
    .find({ ...genderFilter, ...(cityOnly ? { city: myCity } : {}) })
    .limit(200)
    .toArray();

  const myLoc = (me.location as { lat: number; lng: number } | undefined) ?? undefined;

  const eligibleAll = rawDocs.filter(
    (u) =>
      String(u._id) !== myId &&
      !doneSet.has(String(u._id)) &&
      !blockedSet.has(String(u._id)) &&
      !((u.blockedIds as string[]) ?? []).map(String).includes(myId) &&
      wants(u as { seeking?: string; gender?: string }, me)
  );
  // Recycle: once most people are passed, show them again instead of dead-ending.
  const fresh = eligibleAll.filter((u) => !passedSet.has(String(u._id)));
  const pool = fresh.length >= 6 ? fresh : eligibleAll;

  const cards = pool
    .map((u) => {
      const seed: string = u.avatarSeed ?? String(u._id);
      const age: number = typeof u.age === "number" ? u.age : 22 + (hashString(seed) % 13);
      const dist = haversineKm(myLoc, u.location as { lat: number; lng: number } | undefined);
      const interests: string[] = (u.interests ?? []).slice(0, 4).map(pretty);
      const away = myCity && u.city && u.city !== myCity ? (u.city as string) : "";
      return {
        id: String(u._id),
        name: u.name as string,
        age,
        neighborhood: away ? `${u.neighborhood ?? "Somewhere"}, ${away}` : ((u.neighborhood as string) ?? "Nearby"),
        away,
        distanceKm: dist,
        interests,
        bio: (u.datingBio as string) || (u.bio as string) || "",
        prompts: (u.datingPrompts as { q: string; a: string }[] | undefined) ?? [],
        photo: portraitFor(seed, u.gender as string),
        verified: Boolean(u.verification && u.verification !== "none"),
        isNew: u.createdAt ? Date.now() - new Date(u.createdAt as string | Date).getTime() < 21 * 864e5 : false,
      };
    })
    .filter((c) => c.age >= ageLo && c.age <= ageHi)
    // my city first, nearest first; other cities after, so there is always more to explore
    .sort((a, b) => Number(Boolean(a.away)) - Number(Boolean(b.away)) || (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9))
    .slice(0, 40);

  return NextResponse.json({ cards, yourTurn: await yourTurnFor(d, myId) });
}

export async function POST(req: Request) {
  // Record a like or pass. A like that is mutual becomes a match.
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { targetId, action } = await req.json().catch(() => ({}));
  if (!targetId || (action !== "like" && action !== "pass")) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const d = await getDb();
  const myId = String(me._id);

  if (action === "pass") {
    await d.collection("users").updateOne(
      { _id: new ObjectId(myId) },
      { $addToSet: { passedIds: new ObjectId(String(targetId)) } }
    );
    return NextResponse.json({ ok: true });
  }

  // likes pause while people are waiting on a reply from me; passing is always allowed
  const yourTurn = await yourTurnFor(d, myId);
  if (yourTurn >= YOUR_TURN_LIMIT) {
    return NextResponse.json({ error: "reply to your matches first", yourTurn }, { status: 409 });
  }

  // like -> store, check reciprocity
  await d.collection("datingLikes").updateOne(
    { fromId: myId, toId: String(targetId) },
    { $set: { fromId: myId, toId: String(targetId), createdAt: new Date() } },
    { upsert: true }
  );
  const reciprocal = await d
    .collection("datingLikes")
    .findOne({ fromId: String(targetId), toId: myId });

  let matched = false;
  if (reciprocal) {
    matched = true;
    const pair = [myId, String(targetId)].sort();
    const m = await d.collection("datingMatches").updateOne(
      { pair },
      { $set: { pair, createdAt: new Date() } },
      { upsert: true }
    );
    if (m.upsertedCount) {
      const them = await d.collection("users").findOne({ _id: new ObjectId(String(targetId)) }, { projection: { name: 1 } });
      await notify(targetId, "match", `${me.name} matched with you`, "/dating/matches", me._id);
      // the actor is the other person here, so this one is not filtered as "your own action"
      await notify(myId, "match", `${them?.name ?? "Someone"} matched with you`, "/dating/matches", String(targetId));
    }
  }

  const other = await d.collection("users").findOne({ _id: new ObjectId(String(targetId)) });
  return NextResponse.json({
    ok: true,
    matched,
    match: matched && other
      ? { id: String(other._id), name: other.name, photo: portraitFor(other.avatarSeed ?? String(other._id), other.gender as string) }
      : null,
  });
}
