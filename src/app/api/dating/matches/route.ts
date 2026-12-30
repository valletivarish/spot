import { NextResponse } from "next/server";
import { datingStatus } from "@/lib/datingAccess";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { datingPhotoOf } from "@/lib/photos";
import { canAnswer } from "@/lib/datingEligible";
import { eveningVenues, sideOf } from "@/lib/dateVenues";
import { eveningById, eveningsFor, isEvening } from "@/lib/evenings";
import { yourTurnFor, hiddenFor, datingAgeOf } from "@/lib/dating";

type U = { _id: ObjectId; name?: string; age?: number; dob?: string; phone?: string; avatarSeed?: string; gender?: string; neighborhood?: string };

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (datingStatus(me) === "new") return NextResponse.json({ error: "Join Dating first" }, { status: 403 });
  const d = await getDb();
  const myId = String(me._id);
  // blocked either way: gone from every list here
  const hidden = await hiddenFor(d, me);
  const notHidden = (m: Record<string, unknown>) => !(m.pair as string[]).some((p) => p !== myId && hidden.has(p));

  const matches = (await d.collection("datingMatches").find({ pair: myId }).sort({ createdAt: -1 }).toArray()).filter(notHidden);
  const otherIds = matches.map((m) => (m.pair as string[]).find((p) => p !== myId)).filter(Boolean) as string[];

  // Everyone who liked me and I have not answered yet: not liked back (so not matched), not passed, not blocked.
  const [incoming, mine] = await Promise.all([
    d.collection("datingLikes").find({ toId: myId, void: { $ne: true } }).sort({ createdAt: -1 }).toArray(),
    d.collection("datingLikes").find({ fromId: myId, void: { $ne: true } }, { projection: { toId: 1 } }).toArray(),
  ]);
  const acted = new Set([
    ...mine.map((l) => String(l.toId)),
    ...(me.passedIds ?? []).map(String),
    ...hidden,
  ]);
  const asked = new Map(incoming.map((l) => [String(l.fromId), l.evening as unknown]));
  const likerIds = incoming.map((l) => String(l.fromId)).filter((id) => !acted.has(id) && ObjectId.isValid(id));

  const users = (await d
    .collection("users")
    // people who left Dating drop out of matches and likes
    .find({ _id: { $in: [...otherIds, ...likerIds].map((o) => new ObjectId(o)) }, datingJoinedAt: { $exists: true } })
    .toArray()) as U[];
  const byId = new Map(users.map((u) => [String(u._id), u]));

  const venues = likerIds.length ? await eveningVenues(d, me.city) : [];
  const likedMe = likerIds
    .map((id) => byId.get(id))
    // only people you can still answer: not paused, and no match you two already ended
    .filter((u): u is U => !!u && canAnswer(me, u, hidden))
    .map((u) => ({ id: String(u._id), name: u.name ?? "Someone", age: datingAgeOf(u), photo: datingPhotoOf(u),
      // what they said yes to; an older like has none, so it gets the first that suits you both
      asked: isEvening(asked.get(String(u._id))),
      evening: eveningById(asked.get(String(u._id)), sideOf(me), sideOf(u), venues) ?? eveningsFor(sideOf(me), sideOf(u), venues)[0],
    }));
  const yourTurn = await yourTurnFor(d, myId, hidden);

  // open dating threads, so each match knows whether you have talked and whose turn it is
  const convos = (await d.collection("convos").find({ kind: "dating", members: myId, closed: { $ne: true } }).toArray()).filter(
    (c) => !(c.members as string[]).some((m) => m !== myId && hidden.has(m))
  );
  const convoWith = new Map(convos.map((c) => [(c.members as string[]).find((x) => x !== myId)!, c]));

  const out = matches
    .map((m) => {
      const oid = (m.pair as string[]).find((p) => p !== myId)!;
      const u = byId.get(oid);
      if (!u) return null;
      return {
        id: oid,
        name: u.name ?? "Someone",
        age: datingAgeOf(u),
        neighborhood: u.neighborhood ?? "Nearby",
        photo: datingPhotoOf(u),
        matchedAt: m.createdAt,
        chat: (() => {
          const c = convoWith.get(oid);
          return c && c.lastText
            ? { convoId: String(c._id), lastText: c.lastText as string, at: c.lastMessageAt ?? null, yourTurn: Boolean(c.lastFrom && c.lastFrom !== myId) }
            : null;
        })(),
      };
    })
    .filter(Boolean);

  // dates: upcoming ones both said yes to, and invites waiting on my answer
  const otherOf = new Map(convos.map((c) => [String(c._id), (c.members as string[]).find((x) => x !== myId)!]));
  const dateMsgs = await d
    .collection("messages")
    .find({
      convoId: { $in: [...otherOf.keys()] },
      "date.at": { $gte: new Date() },
      $or: [{ "date.status": "accepted" }, { "date.status": "pending", fromId: { $ne: myId } }],
    })
    .sort({ "date.at": 1 })
    .limit(10)
    .toArray();
  const missing = dateMsgs.map((m) => otherOf.get(m.convoId)!).filter((o) => !byId.has(o) && ObjectId.isValid(o));
  if (missing.length) for (const u of (await d.collection("users").find({ _id: { $in: missing.map((o) => new ObjectId(o)) } }).toArray()) as U[]) byId.set(String(u._id), u);
  const dates = dateMsgs.map((m) => {
    const u = byId.get(otherOf.get(m.convoId)!);
    return {
      convoId: m.convoId,
      name: u ? (u.name ?? "Someone") : "Deleted account",
      ...(u ? {} : { deleted: true }),
      photo: u ? datingPhotoOf(u) : "",
      place: m.date.place.name as string,
      at: m.date.at,
      status: m.date.status as "accepted" | "pending",
    };
  });

  return NextResponse.json({ matches: out, likedMe, likedMeCount: likedMe.length, yourTurn, dates });
}
