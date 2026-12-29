import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { convoKey, publish } from "@/lib/liveBus";
import { CLOSE_MESSAGE } from "@/lib/dating";

// "Not feeling it": send a kind sign-off, close the thread and unmatch, so it stops waiting on me.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });

  const d = await getDb();
  const myId = String(me._id);
  const convo = await d.collection("convos").findOne({ _id: new ObjectId(id) });
  if (!convo) return NextResponse.json({ error: "not found" }, { status: 404 });
  const members = convo.members as string[];
  if (!members.includes(myId)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (convo.kind !== "dating") return NextResponse.json({ error: "dating only" }, { status: 400 });
  if (convo.closed) return NextResponse.json({ ok: true });

  const otherId = members.find((m) => m !== myId)!;
  const now = new Date();
  await d.collection("messages").insertOne({ convoId: id, fromId: myId, text: CLOSE_MESSAGE, createdAt: now });
  await d.collection("convos").updateOne(
    { _id: convo._id },
    { $set: { closed: true, closedBy: myId, closedAt: now, lastMessageAt: now, lastText: CLOSE_MESSAGE, lastFrom: myId } }
  );
  // unmatch: drop the match and both likes, and keep them out of my deck
  await d.collection("datingMatches").deleteOne({ pair: [myId, otherId].sort() });
  await d.collection("datingLikes").deleteMany({ $or: [{ fromId: myId, toId: otherId }, { fromId: otherId, toId: myId }] });
  if (ObjectId.isValid(otherId)) {
    // closedIds, unlike passedIds, is never recycled: neither of us sees the other in Discover again
    await d.collection("users").updateOne({ _id: new ObjectId(myId) }, { $addToSet: { passedIds: new ObjectId(otherId), closedIds: otherId } } as never);
    await d.collection("users").updateOne({ _id: new ObjectId(otherId) }, { $addToSet: { closedIds: myId } } as never);
  }
  publish(convoKey(id));
  return NextResponse.json({ ok: true });
}
