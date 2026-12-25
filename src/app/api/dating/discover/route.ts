import { OPEN_TO_ALL } from "@/lib/audience";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { notify } from "@/lib/notify";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { seekingOf, wants, ageRangeOf } from "@/lib/utils";
import { datingPhotoOf, datingPhotosOf } from "@/lib/photos";
import { coverFor, ACTIVITY_COVERS } from "@/lib/covers";
import { YOUR_TURN_LIMIT, yourTurnFor, hiddenFor, datingAgeOf } from "@/lib/dating";
import { datingStatus } from "@/lib/datingAccess";
import { distanceKm, latLngOf } from "@/lib/geo";
import { friendsOf, mutualCount } from "@/lib/friends";
import { inCommon, passesFilters, cleanFilters, type DatingDetails } from "@/lib/datingProfile";
import { firstDateIdea, fitScore, rankDeck } from "@/lib/datingRank";

const CAT_LABEL: Record<string, string> = Object.fromEntries(
  (DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label])
);
const pretty = (id: string) =>
  CAT_LABEL[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // only people who stepped into Dating see it, and only they are seen
  if (datingStatus(me) !== "on") return NextResponse.json({ error: "Join Dating first", status: datingStatus(me) }, { status: 403 });

  const d = await getDb();
  const passedSet = new Set((me.passedIds ?? []).map((x) => String(x)));
  const myId = String(me._id);
  // blocked either way, or a match that was ended: never shown again, not even when the deck recycles
  const hidden = await hiddenFor(d, me);
  const closedSet = new Set((((me as { closedIds?: unknown[] }).closedIds) ?? []).map(String));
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
    .find({
      ...genderFilter,
      ...(cityOnly ? { city: myCity } : {}),
      datingJoinedAt: { $exists: true },
      datingOff: { $ne: true },
      // skip people already done with in the query itself, so the 200 cap never fills up with them
      _id: { $nin: [myId, ...doneSet, ...hidden, ...closedSet].filter((x) => ObjectId.isValid(x)).map((x) => new ObjectId(x)) },
      closedIds: { $ne: myId },
    })
    .limit(200)
    .toArray();

  const myLoc = latLngOf(me.location);
  const filters = cleanFilters(me.datingFilters);

  const eligibleAll = rawDocs.filter(
    (u) =>
      String(u._id) !== myId &&
      !doneSet.has(String(u._id)) &&
      !hidden.has(String(u._id)) &&
      !closedSet.has(String(u._id)) &&
      !((u.closedIds as string[]) ?? []).map(String).includes(myId) &&
      // no name, or no real age (seed data aside), or under 18: not in Dating
      typeof u.name === "string" && u.name.trim() !== "" &&
      (datingAgeOf(u) ?? 0) >= 18 &&
      // a card needs a real photo: no photo, no card, until they add one
      datingPhotosOf(u).length > 0 &&
      wants(u as { seeking?: string; gender?: string }, me)
  );
  // Recycle: once most people are passed, show them again instead of dead-ending.
  const fresh = eligibleAll.filter((u) => !passedSet.has(String(u._id)));
  const pool = fresh.length >= 6 ? fresh : eligibleAll;

  const cards = pool
    .map((u) => {
      const seed: string = u.avatarSeed ?? String(u._id);
      const age = datingAgeOf(u)!; // eligibleAll guarantees a real (or seed) age of 18+
      const dist = distanceKm(myLoc, latLngOf(u.location));
      const interestIds: string[] = (u.interests ?? []).slice(0, 4);
      const interests: string[] = interestIds.map(pretty);
      const away = myCity && u.city && u.city !== myCity ? (u.city as string) : "";
      return {
        id: String(u._id),
        name: u.name as string,
        age,
        details: (u.datingDetails as DatingDetails | undefined) ?? {},
        interestIds: (u.interests as string[] | undefined) ?? [],
        neighborhood: away ? `${u.neighborhood ?? "Somewhere"}, ${away}` : ((u.neighborhood as string) ?? "Nearby"),
        away,
        distanceKm: dist,
        interests,
        bio: (u.datingBio as string) || (u.bio as string) || "",
        prompts: (u.datingPrompts as { q: string; a: string }[] | undefined) ?? [],
        photo: datingPhotoOf(u),
        photos: datingPhotosOf(u).slice(1),
        // collage filler: covers for what they're into, after their own post photos (added below)
        interestPics: interestIds.filter((i) => ACTIVITY_COVERS.has(i)).map((i) => ({ src: coverFor(i, seed, 600), label: pretty(i) })),
        verified: Boolean(u.verification && u.verification !== "none"),
        isNew: u.createdAt ? Date.now() - new Date(u.createdAt as string | Date).getTime() < 21 * 864e5 : false,
      };
    })
    .filter((c) => c.age >= ageLo && c.age <= ageHi)
    .filter((c) => passesFilters({ details: c.details, km: c.distanceKm }, filters))
    // my city first, nearest first; other cities after, so there is always more to explore
    .sort((a, b) => Number(Boolean(a.away)) - Number(Boolean(b.away)) || (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9))
    .slice(0, 40);

  // Their own recent posts: photos lead the collage, the newest post is their vibe right now.
  const shut = new Set(rawDocs.filter((u) => u.privacy === "private").map((u) => String(u._id)));
  const recent = await d
    .collection("posts")
    .find({ ...OPEN_TO_ALL, authorId: { $in: cards.filter((c) => !shut.has(c.id)).map((c) => c.id) }, createdAt: { $gte: new Date(Date.now() - 30 * 864e5) } }, { projection: { image: 0 } })
    .sort({ createdAt: -1 })
    .limit(400)
    .toArray();
  // "Why you two": plans you've both been to, friends you share, then what your profiles share
  const ids = cards.map((c) => c.id);
  const [graph, together] = await Promise.all([
    friendsOf(d, [myId, ...ids]),
    d
      .collection("activities")
      .find(
        { startAt: { $lt: new Date(), $gte: new Date(Date.now() - 90 * 864e5) }, rsvps: { $elemMatch: { userId: myId, status: "in" } }, "rsvps.userId": { $in: ids } },
        { projection: { title: 1, rsvps: 1 } },
      )
      .sort({ startAt: -1 })
      .limit(50)
      .toArray(),
  ]);
  const mineF = graph.get(myId) ?? new Set<string>();
  const meSide = { details: (me.datingDetails as DatingDetails | undefined) ?? {}, interests: (me.interests as string[] | undefined) ?? [] };
  const fit = new Map<string, number>();
  const deckAll = cards.map(({ interestPics, interestIds, ...c }) => {
    const samePlans = together
      .filter((a) => ((a.rsvps as { userId: string; status: string }[]) ?? []).some((r) => r.userId === c.id && r.status === "in"))
      .map((a) => String(a.title));
    const mutualFriends = mutualCount(mineF, graph.get(c.id));
    const common = inCommon(meSide, { details: c.details, interests: interestIds }, { samePlans, mutualFriends }, pretty);
    fit.set(
      c.id,
      fitScore({
        samePlans: samePlans.length,
        mutualFriends,
        sharedInterests: meSide.interests.filter((x) => interestIds.includes(x)).length,
        sameIntent: Boolean(meSide.details.intent && meSide.details.intent === c.details.intent),
        km: c.distanceKm,
        away: Boolean(c.away),
        verified: c.verified,
        hasPrompts: c.prompts.some((x) => x.a?.trim()),
        isNew: c.isNew,
      }),
    );
    const mine = recent.filter((p) => p.authorId === c.id);
    const postPics = mine
      .map((p) => ({ src: p.hasImage ? `/api/meet/posts/${p._id}/image` : ((p.photo as string | undefined) ?? ""), label: (p.text as string | undefined) ?? "" }))
      .filter((p) => p.src);
    const latest = mine.find((p) => p.text);
    return {
      ...c,
      common,
      gallery: [...postPics, ...interestPics].slice(0, 5),
      vibe: latest ? { text: latest.text as string, at: new Date(latest.createdAt as Date).toISOString(), place: (latest.neighborhood as string) ?? "" } : null,
    };
  });
  // best fit first (shared plans, friends, interests, intent, then closeness), reshuffled a little each day
  const deck = rankDeck(deckAll, (c) => fit.get(c.id) ?? 0, Math.floor(Date.now() / 864e5) + myId.length);

  const matchedWith = new Set(myMatches.flatMap((m) => (m.pair as string[]).map(String)));
  const likesOut = myLikes.filter((l) => !matchedWith.has(String(l.toId)) && !hidden.has(String(l.toId))).length;
  return NextResponse.json({ cards: deck, likesOut, yourTurn: await yourTurnFor(d, myId, hidden) });
}

export async function POST(req: Request) {
  // Record a like (super or not), a pass, or undo the last one. A like that is mutual becomes a match.
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (datingStatus(me) !== "on") return NextResponse.json({ error: "Join Dating first" }, { status: 403 });
  const { targetId, action, super: isSuper } = await req.json().catch(() => ({}));
  if (!targetId || !ObjectId.isValid(String(targetId)) || !["like", "pass", "undo"].includes(action)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const d = await getDb();
  const myId = String(me._id);

  if (action === "undo") {
    // rewind: forget the pass, and the like too unless it already became a match
    await d.collection("users").updateOne(
      { _id: new ObjectId(myId) },
      { $pull: { passedIds: { $in: [new ObjectId(String(targetId)), String(targetId)] } } } as never
    );
    const matched = await d.collection("datingMatches").findOne({ pair: [myId, String(targetId)].sort() });
    if (!matched) await d.collection("datingLikes").deleteOne({ fromId: myId, toId: String(targetId) });
    return NextResponse.json({ ok: true, undone: !matched });
  }

  const hidden = await hiddenFor(d, me);
  if (hidden.has(String(targetId))) return NextResponse.json({ error: "not available" }, { status: 403 });
  // you can only like someone who is in Dating themselves
  if (action === "like") {
    const them = await d.collection("users").findOne({ _id: new ObjectId(String(targetId)) }, { projection: { datingJoinedAt: 1, datingOff: 1 } });
    if (!them || datingStatus(them as { datingJoinedAt?: unknown; datingOff?: unknown }) !== "on") return NextResponse.json({ error: "not available" }, { status: 403 });
  }

  if (action === "pass") {
    await d.collection("users").updateOne(
      { _id: new ObjectId(myId) },
      { $addToSet: { passedIds: new ObjectId(String(targetId)) } }
    );
    return NextResponse.json({ ok: true });
  }

  // likes pause while people are waiting on a reply from me; passing is always allowed
  const yourTurn = await yourTurnFor(d, myId, hidden);
  if (yourTurn >= YOUR_TURN_LIMIT) {
    return NextResponse.json({ error: "reply to your matches first", yourTurn }, { status: 409 });
  }

  // like -> store, check reciprocity
  await d.collection("datingLikes").updateOne(
    { fromId: myId, toId: String(targetId) },
    { $set: { fromId: myId, toId: String(targetId), super: isSuper === true, createdAt: new Date() } },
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
      ? {
          id: String(other._id),
          name: other.name,
          photo: datingPhotoOf(other),
          // an easy, public first date from what you both like
          ...(() => {
            const f = firstDateIdea((me.interests as string[] | undefined) ?? [], (other.interests as string[] | undefined) ?? []);
            return { idea: f.idea, ideaBecause: f.because ? pretty(f.because) : null };
          })(),
        }
      : null,
  });
}
