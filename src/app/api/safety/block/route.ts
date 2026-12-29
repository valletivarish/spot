import { followId, follows } from "@/lib/follows";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { photoOf } from "@/lib/photos";

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const ids = (me.blockedIds ?? []).map((x) => String(x));
  if (ids.length === 0) return NextResponse.json({ blocked: [] });
  const d = await getDb();
  const users = await d.collection("users").find({ _id: { $in: ids.map((i) => new ObjectId(i)) } }).toArray();
  return NextResponse.json({
    blocked: users.map((u) => ({
      id: String(u._id),
      name: u.name as string,
      photo: photoOf(u),
    })),
  });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { targetId: raw, action } = (await req.json().catch(() => null)) ?? {};
  const targetId = cleanId(raw);
  if (!targetId) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const myId = String(me._id);
  if (targetId === myId) return NextResponse.json({ error: "bad id" }, { status: 400 });
  if (action === "unblock") {
    // unblocking lifts the wall, but an ended match stays ended (closedIds is kept)
    await d.collection("users").updateOne({ _id: new ObjectId(myId) }, { $pull: { blockedIds: targetId } } as never);
    // the friends chat my block closed opens again, unless they've blocked me too
    const theyBlock = await d.collection("users").findOne({ _id: new ObjectId(targetId), blockedIds: myId }, { projection: { _id: 1 } });
    if (!theyBlock)
      await d.collection("convos").updateMany(
        { members: { $all: [myId, targetId] }, kind: { $ne: "dating" }, blocked: true }, // whoever closed it: if both had blocked, the last unblock reopens it; a dating thread closed by an unmatch is never touched
        { $unset: { closed: "", closedBy: "", closedAt: "", blocked: "" } }
      );
    return NextResponse.json({ ok: true, blocked: false });
  }
  const now = new Date();
  await Promise.all([
    follows(d).deleteMany({ _id: { $in: [followId(myId, targetId), followId(targetId, myId)] } }),
    d.collection("users").updateOne({ _id: new ObjectId(myId) }, { $addToSet: { blockedIds: targetId, closedIds: targetId } } as never),
    d.collection("users").updateOne({ _id: new ObjectId(targetId) }, { $addToSet: { closedIds: myId } } as never),
    // every thread between us closes and the match goes. My like goes; theirs stays but is void, so it never shows or matches
    // and their "likes sent" count doesn't move (deleting it would tell them they were blocked)
    d.collection("convos").updateMany(
      { members: { $all: [myId, targetId] }, closed: { $ne: true } },
      { $set: { closed: true, closedBy: myId, closedAt: now, blocked: true } }
    ),
    d.collection("datingMatches").deleteOne({ pair: [myId, targetId].sort() }),
    d.collection("datingLikes").deleteMany({ fromId: myId, toId: targetId }),
    d.collection("datingLikes").updateMany({ fromId: targetId, toId: myId }, { $set: { void: true } }),
    // a host and a guest who block each other can't stay on each other's plans (ones still to come)
    d.collection("activities").updateMany({ organizerId: { $in: [myId, new ObjectId(myId)] }, startAt: { $gte: new Date(Date.now() - 12 * 36e5) } }, { $pull: { rsvps: { userId: targetId } } } as never),
    d.collection("activities").updateMany({ organizerId: { $in: [targetId, new ObjectId(targetId)] }, startAt: { $gte: new Date(Date.now() - 12 * 36e5) } }, { $pull: { rsvps: { userId: myId } } } as never),
  ]);
  return NextResponse.json({ ok: true, blocked: true });
}
