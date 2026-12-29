import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { allow, tooMany } from "@/lib/rateLimit";
import { notify } from "@/lib/notify";
import { hiddenFor } from "@/lib/dating";
import { FACE_FIELDS, photoOf } from "@/lib/photos";
import { friendsOf, friendshipIdFor, mutualCount, pairOf, statusFor, type Friendship } from "@/lib/friends";

type Action = "request" | "accept" | "decline" | "cancel" | "remove";
const ACTIONS: Action[] = ["request", "accept", "decline", "cancel", "remove"];

/** Your friends, requests waiting on you, and requests you sent. */
export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const myId = String(me._id);
  const [docs, hidden] = await Promise.all([
    d.collection<Friendship>("friendships").find({ members: myId }).sort({ respondedAt: -1, createdAt: -1 }).toArray(),
    hiddenFor(d, me),
  ]);
  const rows = docs
    .map((f) => ({ f, other: f.members[0] === myId ? f.members[1] : f.members[0] }))
    .filter(({ other }) => !hidden.has(other) && ObjectId.isValid(other));

  const ids = rows.map((r) => r.other);
  const [users, theirFriends] = await Promise.all([
    d
      .collection("users")
      .find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }, { projection: { neighborhood: 1, ...FACE_FIELDS } })
      .toArray(),
    friendsOf(d, ids),
  ]);
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const mine = new Set(rows.filter((r) => r.f.status === "accepted").map((r) => r.other));

  const people = rows
    .filter((r) => byId.has(r.other))
    .map(({ f, other }) => {
      const u = byId.get(other)!;
      return {
        id: other,
        name: u.name as string,
        neighborhood: (u.neighborhood as string) ?? "",
        photo: photoOf(u),
        status: statusFor(f, myId),
        mutual: mutualCount(mine, theirFriends.get(other)),
        since: (f.respondedAt ?? f.createdAt).toISOString(),
      };
    });

  return NextResponse.json({
    friends: people.filter((p) => p.status === "friends"),
    incoming: people.filter((p) => p.status === "received"),
    outgoing: people.filter((p) => p.status === "sent"),
  });
}

/** Send, accept, decline or cancel a request, or unfriend. Returns where you now stand. */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { targetId: raw, action } = (await req.json().catch(() => null)) ?? {};
  const targetId = cleanId(raw);
  const myId = String(me._id);
  if (!targetId || targetId === myId || !ACTIONS.includes(action)) {
    return NextResponse.json({ error: "Couldn't find that person" }, { status: 400 });
  }
  const d = await getDb();
  const col = d.collection<Friendship>("friendships");
  const members = pairOf(myId, targetId);
  const existing = await col.findOne({ members });
  const now = new Date();

  if ((action === "request" || action === "accept") && (await hiddenFor(d, me)).has(targetId)) return NextResponse.json({ error: "You can't add this person" }, { status: 403 });
  if (action === "request") {
    if (!(await allow(d, `friend:${myId}`, 100, 86400))) return tooMany("You've sent a lot of friend requests today. Try again tomorrow.");
    const them = await d.collection("users").findOne({ _id: new ObjectId(targetId) }, { projection: { _id: 1 } });
    if (!them) return NextResponse.json({ error: "Couldn't find that person" }, { status: 404 });
    // They already asked you: adding them back is a yes.
    if (existing?.status === "pending" && existing.requesterId === targetId) {
      await col.updateOne({ _id: existing._id }, { $set: { status: "accepted", respondedAt: now } });
      await notify(targetId, "friend", `${me.name} accepted your friend request`, "/meet/you/friends", me._id);
      return NextResponse.json({ status: "friends" });
    }
    if (!existing) {
      // upsert on the pair with a fixed id: of two requests at once, one makes the row and tells them
      const made = await d.collection("friendships").updateOne({ members }, { $setOnInsert: { _id: friendshipIdFor(members) as never, members, requesterId: myId, status: "pending", createdAt: now } }, { upsert: true }).catch((e) => (e?.code === 11000 ? null : Promise.reject(e)));
      if (made?.upsertedCount) await notify(targetId, "friend", `${me.name} sent you a friend request`, "/meet/you/friends", me._id);
    }
    return NextResponse.json({ status: statusFor(existing ?? { status: "pending", requesterId: myId }, myId) });
  }

  if (action === "accept") {
    if (existing?.status !== "pending" || existing.requesterId !== targetId) {
      return NextResponse.json({ error: "That request is no longer there" }, { status: 409 });
    }
    await col.updateOne({ _id: existing._id }, { $set: { status: "accepted", respondedAt: now } });
    await notify(targetId, "friend", `${me.name} accepted your friend request`, "/meet/you/friends", me._id);
    return NextResponse.json({ status: "friends" });
  }

  // decline (their request), cancel (mine) and remove (a friendship) all end the connection quietly
  const allowed =
    (action === "decline" && existing?.status === "pending" && existing.requesterId === targetId) ||
    (action === "cancel" && existing?.status === "pending" && existing.requesterId === myId) ||
    (action === "remove" && existing?.status === "accepted");
  if (existing && allowed) await col.deleteOne({ _id: existing._id });
  return NextResponse.json({ status: "none" });
}
