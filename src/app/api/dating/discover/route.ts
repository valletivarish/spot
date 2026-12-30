import { cleanFilms, sharedFilms } from "@/lib/films";
import { OPEN_TO_ALL } from "@/lib/audience";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { notify } from "@/lib/notify";
import { pretty } from "@/lib/categoryLabel";
import { seekingOf } from "@/lib/utils";
import { datingPhotoOf, datingPhotosOf } from "@/lib/photos";
import { coverFor, ACTIVITY_COVERS } from "@/lib/covers";
import { YOUR_TURN_LIMIT, yourTurnFor, hiddenFor, datingAgeOf } from "@/lib/dating";
import { canAnswer, canShow } from "@/lib/datingEligible";
import { cleanId } from "@/lib/ids";
import { allow, tooMany } from "@/lib/rateLimit";
import { datingStatus } from "@/lib/datingAccess";
import { latLngOf, roughKm } from "@/lib/geo";
import { friendsOf, mutualCount } from "@/lib/friends";
import { inCommon, type DatingDetails } from "@/lib/datingProfile";
import { fitScore, pickToday, rankDeck, type Today } from "@/lib/datingRank";
import { dayIST } from "@/lib/adda";
import { eveningVenues, sideOf } from "@/lib/dateVenues";
import { eveningById, eveningsFor, isEvening } from "@/lib/evenings";

export async function GET(req: Request) {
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
    d.collection("datingLikes").find({ fromId: myId }, { projection: { toId: 1, void: 1 } }).toArray(),
    d.collection("datingMatches").find({ pair: myId }, { projection: { pair: 1 } }).toArray(),
  ]);
  // a void like went to someone the deck wouldn't show; if that changes, they can still come up
  const doneSet = new Set([...myLikes.filter((l) => !l.void).map((l) => String(l.toId)), ...myMatches.flatMap((m) => (m.pair as string[]).map(String))]);

  // Everyone in the city is a candidate; dating is a lens over the same people graph.
  // Both sides have to want each other: I see people of the gender I seek, who seek mine.
  const seeking = seekingOf(me);
  const genderFilter =
    seeking === "women" ? { gender: "female" } : seeking === "men" ? { gender: "male" } : {};

  const myCity = (me.city as string | undefined) ?? "";
  const cityOnly = me.datingScope === "city" && myCity;

  const where = {
    ...genderFilter,
    datingJoinedAt: { $exists: true },
    datingOff: { $ne: true },
    // skip people already done with in the query itself, so the 200 cap never fills up with them
    _id: { $nin: [myId, ...doneSet, ...hidden, ...closedSet].filter((x) => ObjectId.isValid(x)).map((x) => new ObjectId(x)) },
    closedIds: { $ne: myId },
  };
  const CAP = 200;
  const people = d.collection("users");
  // my own city first (users.city is indexed), then other cities fill what's left, so a big city elsewhere can't push mine out of the cap
  const here = myCity ? await people.find({ ...where, city: myCity }).limit(CAP).toArray() : [];
  const rawDocs = cityOnly
    ? here
    : [...here, ...(here.length < CAP ? await people.find(myCity ? { ...where, city: { $ne: myCity } } : where).limit(CAP - here.length).toArray() : [])];

  const myLoc = latLngOf(me.location);

  const eligibleAll = rawDocs.filter((u) => !doneSet.has(String(u._id)) && canShow(me, u, hidden));
  // Recycle: once most people are passed, show them again instead of dead-ending.
  const fresh = eligibleAll.filter((u) => !passedSet.has(String(u._id)));
  const pool = fresh.length >= 6 ? fresh : eligibleAll;

  const cards = pool
    .map((u) => {
      const seed: string = u.avatarSeed ?? String(u._id);
      const age = datingAgeOf(u)!; // canShow guarantees a real (or seed) age of 18+
      const dist = roughKm(myLoc, latLngOf(u.location));
      const interestIds: string[] = (u.interests ?? []).slice(0, 4);
      const interests: string[] = interestIds.map(pretty);
      const away = myCity && u.city && u.city !== myCity ? (u.city as string) : "";
      return {
        id: String(u._id),
        name: u.name as string,
        age,
        details: (u.datingDetails as DatingDetails | undefined) ?? {},
        interestIds: (u.interests as string[] | undefined) ?? [],
        films: cleanFilms(u.films),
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
    // my city first, nearest first; other cities after, so there is always more to explore
    .sort((a, b) => Number(Boolean(a.away)) - Number(Boolean(b.away)) || (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9))
    .slice(0, 40);

  // Their own recent posts: photos lead the collage, the newest post is their vibe right now.
  const shut = new Set(rawDocs.filter((u) => u.privacy === "private").map((u) => String(u._id)));
  const recent = await d
    .collection("posts")
    .find({ ...OPEN_TO_ALL, authorId: { $in: cards.filter((c) => !shut.has(c.id)).map((c) => c.id) }, createdAt: { $gte: new Date(Date.now() - 30 * 864e5) } }, { projection: { authorId: 1, text: 1, photo: 1, createdAt: 1, neighborhood: 1, hasImage: { $gt: [{ $strLenCP: { $ifNull: ["$image", ""] } }, 0] } } })
    .sort({ createdAt: -1 })
    .limit(400)
    .toArray();
  // "Why you two": plans you've both been to, friends you share, then what your profiles share
  const ids = cards.map((c) => c.id);
  const weekAgo = new Date(Date.now() - 7 * 864e5);
  const [graph, together, likedMe, wanted, votes, venues] = await Promise.all([
    friendsOf(d, [myId, ...ids]),
    d
      .collection("activities")
      .find(
        { startAt: { $lt: new Date(), $gte: new Date(Date.now() - 90 * 864e5) }, status: { $ne: "cancelled" }, rsvps: { $elemMatch: { userId: myId, status: "in" } }, "rsvps.userId": { $in: ids } },
        { projection: { title: 1, rsvps: 1 } },
      )
      .sort({ startAt: -1 })
      .limit(50)
      .toArray(),
    d.collection("datingLikes").find({ toId: myId, fromId: { $in: ids }, void: { $ne: true } }, { projection: { fromId: 1, evening: 1 } }).toArray(),
    d.collection("datingLikes").aggregate<{ _id: string; n: number }>([{ $match: { toId: { $in: ids }, void: { $ne: true }, createdAt: { $gte: weekAgo } } }, { $group: { _id: "$toId", n: { $sum: 1 } } }]).toArray(),
    // a private account's Adda answers are for people they know, so they don't count here
    d.collection("addaVotes").find({ userId: { $in: [myId, ...ids.filter((id) => !shut.has(id))] }, createdAt: { $gte: new Date(Date.now() - 60 * 864e5) } }, { projection: { userId: 1, q: 1, option: 1 } }).toArray(),
    eveningVenues(d, myCity),
  ]);
  const asked = new Map(likedMe.map((l) => [String(l.fromId), l.evening as string | undefined]));
  const attention = new Map(wanted.map((w) => [w._id, w.n]));
  const mySaid = new Map(votes.filter((v) => v.userId === myId).map((v) => [v.q, v.option]));
  const adda = new Map<string, { both: number; same: number }>();
  for (const v of votes) {
    if (v.userId === myId || !mySaid.has(v.q)) continue;
    const a = adda.get(v.userId) ?? { both: 0, same: 0 };
    adda.set(v.userId, { both: a.both + 1, same: a.same + Number(mySaid.get(v.q) === v.option) });
  }
  const docs = new Map(rawDocs.map((u) => [String(u._id), u]));
  const mineF = graph.get(myId) ?? new Set<string>();
  const meSide = { details: (me.datingDetails as DatingDetails | undefined) ?? {}, interests: (me.interests as string[] | undefined) ?? [], films: cleanFilms(me.films) };
  const fit = new Map<string, number>();
  const deckAll = cards.map(({ interestPics, interestIds, ...c }) => {
    const samePlans = together
      .filter((a) => ((a.rsvps as { userId: string; status: string }[]) ?? []).some((r) => r.userId === c.id && r.status === "in"))
      .map((a) => String(a.title));
    const mutualFriends = mutualCount(mineF, graph.get(c.id));
    const agree = adda.get(c.id) ?? { both: 0, same: 0 };
    const common = inCommon(meSide, { details: c.details, interests: interestIds, films: c.films }, { samePlans, mutualFriends, addaBoth: agree.both, addaSame: agree.same }, pretty);
    fit.set(
      c.id,
      fitScore({
        samePlans: samePlans.length,
        mutualFriends,
        sharedInterests: meSide.interests.filter((x) => interestIds.includes(x)).length,
        sharedFilms: sharedFilms(meSide.films, c.films).length,
        addaBoth: agree.both,
        addaSame: agree.same,
        likesMe: asked.has(c.id),
        attention: attention.get(c.id) ?? 0,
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
      evenings: eveningsFor(sideOf(me), sideOf(docs.get(c.id)!), venues, Date.now(), asked.get(c.id)),
      asked: isEvening(asked.get(c.id)), // the first evening is the one they already said yes to
      gallery: [...postPics, ...interestPics].slice(0, 5),
      vibe: latest ? { text: latest.text as string, at: new Date(latest.createdAt as Date).toISOString(), place: (latest.neighborhood as string) ?? "" } : null,
    };
  });
  // best fit first (shared plans, friends, interests, intent, then closeness), reshuffled a little each day
  const deck = rankDeck(deckAll, (c) => fit.get(c.id) ?? 0, Math.floor(Date.now() / 864e5) + myId.length);

  // today's five come first, then everyone else for anyone who wants to keep looking
  const day = dayIST();
  const answered = new Set([...doneSet, ...passedSet]);
  const saved = (me as { datingToday?: Today }).datingToday;
  const today = pickToday(saved, day, deck.map((c) => c.id), answered, new URL(req.url).searchParams.get("refill") === "1");
  if (JSON.stringify(today) !== JSON.stringify(saved)) await people.updateOne({ _id: new ObjectId(myId) }, { $set: { datingToday: today } });
  const five = today.ids.filter((id) => !answered.has(id)).flatMap((id) => deck.find((c) => c.id === id) ?? []);
  const rest = deck.filter((c) => !five.includes(c));

  const matchedWith = new Set(myMatches.flatMap((m) => (m.pair as string[]).map(String)));
  // void ones count too: a number that didn't move would give away that the like went nowhere (a block deletes likes itself)
  const likesOut = myLikes.filter((l) => !matchedWith.has(String(l.toId))).length;
  return NextResponse.json({ cards: [...five, ...rest], today: { left: five.length, of: today.ids.length }, likesOut, yourTurn: await yourTurnFor(d, myId, hidden) });
}

export async function POST(req: Request) {
  // Say yes to an evening with someone (a like), pass, or undo the last one. A like that is mutual becomes a match.
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (datingStatus(me) !== "on") return NextResponse.json({ error: "Join Dating first" }, { status: 403 });
  const { targetId: raw, action, evening: rawEvening } = (await req.json().catch(() => null)) ?? {};
  const targetId = cleanId(raw);
  const evening = isEvening(rawEvening) ? rawEvening : null;
  const myId = String(me._id);
  if (!targetId || targetId === myId || !["like", "pass", "undo"].includes(action)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const d = await getDb();
  if (!(await allow(d, `dating-${action}:${myId}`, action === "like" ? 300 : 1500, 3600))) return tooMany("That's a lot for one hour. Take a break and come back later.");

  if (action === "undo") {
    // rewind: forget the pass, and the like too unless it already became a match
    await d.collection("users").updateOne(
      { _id: new ObjectId(myId) },
      { $pull: { passedIds: { $in: [new ObjectId(targetId), targetId] } } } as never
    );
    const matched = await d.collection("datingMatches").findOne({ pair: [myId, targetId].sort() });
    if (!matched) await d.collection("datingLikes").deleteOne({ fromId: myId, toId: targetId });
    return NextResponse.json({ ok: true, undone: !matched });
  }

  if (action === "pass") {
    await d.collection("users").updateOne(
      { _id: new ObjectId(myId) },
      { $addToSet: { passedIds: new ObjectId(targetId) } }
    );
    return NextResponse.json({ ok: true });
  }

  const hidden = await hiddenFor(d, me);
  // likes pause while people are waiting on a reply from me; passing is always allowed
  const yourTurn = await yourTurnFor(d, myId, hidden);
  if (yourTurn >= YOUR_TURN_LIMIT) {
    return NextResponse.json({ error: "reply to your matches first", yourTurn }, { status: 409 });
  }

  const likedMe = () => d.collection("datingLikes").findOne({ fromId: targetId, toId: myId, void: { $ne: true } });
  const [them, likedFirst] = await Promise.all([d.collection("users").findOne({ _id: new ObjectId(targetId) }), likedMe()]);
  // answering someone in "Liked you" works whatever either of you filters by now; anyone else has to be in my deck
  const ok = !!them && (likedFirst ? canAnswer : canShow)(me, them, hidden);

  // like -> store, check reciprocity. A like that can't land is kept as void: they never see it and it never
  // matches, but every answer from here on looks the same, so nobody can test who is in Dating or who blocked them.
  const save = () =>
    d.collection("datingLikes").updateOne(
      { fromId: myId, toId: targetId },
      ok
        ? { $set: { ...(evening ? { evening } : {}), createdAt: new Date() }, $unset: { void: "" } }
        : { $setOnInsert: { void: true, createdAt: new Date() } },
      { upsert: true }
    );
  // two taps at once can both try to insert; the unique pair lets one win and the other just updates
  await save().catch((e) => (e?.code === 11000 ? save() : Promise.reject(e)));
  // asked again after saving mine, so two likes at the same moment still match
  const reciprocal = await likedMe();
  if (!ok || !reciprocal) return NextResponse.json({ ok: true, matched: false, match: null });

  const pair = [myId, targetId].sort();
  // the evening you just said yes to, or theirs if you liked them back without looking at one
  const chosen = evening ?? (isEvening(reciprocal.evening) ? reciprocal.evening : null);
  const both = !!chosen && reciprocal.evening === chosen;
  const m = await d.collection("datingMatches").updateOne(
    { pair },
    { $set: { pair, createdAt: new Date(), ...(chosen ? { evening: chosen, both } : {}) } },
    { upsert: true }
  );
  if (m.upsertedCount) {
    await notify(targetId, "match", `${me.name} matched with you`, "/dating/matches", me._id);
    // the actor is the other person here, so this one is not filtered as "your own action"
    await notify(myId, "match", `${them.name ?? "Someone"} matched with you`, "/dating/matches", targetId);
  }

  const venues = await eveningVenues(d, me.city);
  const plan = eveningById(chosen, sideOf(me), sideOf(them), venues) ?? eveningsFor(sideOf(me), sideOf(them), venues)[0];
  return NextResponse.json({
    ok: true,
    matched: true,
    match: { id: targetId, name: them.name, photo: datingPhotoOf(them), evening: plan, both },
  });
}
