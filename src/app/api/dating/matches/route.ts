import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { hashString } from "@/lib/utils";
import { portraitFor } from "@/lib/photos";
import { yourTurnFor } from "@/lib/dating";

type U = { _id: ObjectId; name?: string; age?: number; avatarSeed?: string; gender?: string; neighborhood?: string };
const ageOf = (u: U, seed: string) => (typeof u.age === "number" ? u.age : 22 + (hashString(seed) % 13));

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const myId = String(me._id);

  const matches = await d.collection("datingMatches").find({ pair: myId }).sort({ createdAt: -1 }).toArray();
  const otherIds = matches.map((m) => (m.pair as string[]).find((p) => p !== myId)).filter(Boolean) as string[];

  // Everyone who liked me and I have not answered yet: not liked back (so not matched), not passed, not blocked.
  const [incoming, mine] = await Promise.all([
    d.collection("datingLikes").find({ toId: myId }).sort({ createdAt: -1 }).toArray(),
    d.collection("datingLikes").find({ fromId: myId }, { projection: { toId: 1 } }).toArray(),
  ]);
  const acted = new Set([
    ...mine.map((l) => String(l.toId)),
    ...(me.passedIds ?? []).map(String),
    ...(me.blockedIds ?? []).map(String),
  ]);
  const likerIds = incoming.map((l) => String(l.fromId)).filter((id) => !acted.has(id) && ObjectId.isValid(id));

  const users = (await d
    .collection("users")
    .find({ _id: { $in: [...otherIds, ...likerIds].map((o) => new ObjectId(o)) } })
    .toArray()) as U[];
  const byId = new Map(users.map((u) => [String(u._id), u]));

  const likedMe = likerIds
    .map((id) => byId.get(id))
    .filter((u): u is U => !!u)
    .map((u) => {
      const seed = u.avatarSeed ?? String(u._id);
      return { id: String(u._id), name: u.name ?? "Someone", age: ageOf(u, seed), photo: portraitFor(seed, u.gender) };
    });
  const yourTurn = await yourTurnFor(d, myId);

  const out = matches
    .map((m) => {
      const oid = (m.pair as string[]).find((p) => p !== myId)!;
      const u = byId.get(oid);
      if (!u) return null;
      const seed = u.avatarSeed ?? oid;
      return {
        id: oid,
        name: u.name ?? "Someone",
        age: ageOf(u, seed),
        neighborhood: u.neighborhood ?? "Nearby",
        photo: portraitFor(seed, u.gender),
        matchedAt: m.createdAt,
      };
    })
    .filter(Boolean);

  // dates: upcoming ones both said yes to, and invites waiting on my answer
  const convos = await d.collection("convos").find({ kind: "dating", members: myId, closed: { $ne: true } }).toArray();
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
      name: u?.name ?? "Someone",
      photo: u ? portraitFor(u.avatarSeed ?? String(u._id), u.gender) : "",
      place: m.date.place.name as string,
      at: m.date.at,
      status: m.date.status as "accepted" | "pending",
    };
  });

  return NextResponse.json({ matches: out, likedMe, likedMeCount: likedMe.length, yourTurn, dates });
}
