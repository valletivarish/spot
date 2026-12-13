import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { notify } from "@/lib/notify";

// "Say hi" from Nearby: opens the Friends thread with someone and sends a real first
// message, so neither side ever sees an empty conversation. Saying hi again just reopens it.
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { targetId } = await req.json().catch(() => ({}));
  const myId = String(me._id);
  if (typeof targetId !== "string" || !ObjectId.isValid(targetId) || targetId === myId) {
    return NextResponse.json({ error: "Couldn't find that person" }, { status: 400 });
  }
  const d = await getDb();
  const them = await d.collection("users").findOne({ _id: new ObjectId(targetId) }, { projection: { blockedIds: 1 } });
  const blocked = (ids: unknown, id: string) => ((ids as unknown[]) ?? []).map(String).includes(id);
  if (!them || blocked(them.blockedIds, myId) || blocked(me.blockedIds, targetId)) {
    return NextResponse.json({ error: "You can't message this person" }, { status: 403 });
  }

  const members = [myId, targetId].sort();
  const now = new Date();
  const text = "Hi";
  const r = await d.collection("convos").findOneAndUpdate(
    { members, kind: "friends" },
    { $setOnInsert: { members, kind: "friends", createdAt: now, lastMessageAt: now, lastText: "" } },
    { upsert: true, returnDocument: "after" },
  );
  const convoId = String(r!._id);
  // new thread, or an empty one left by an older "Say hi": send the hi now
  if (!r!.lastText) {
    await d.collection("messages").insertOne({ convoId, fromId: myId, text, createdAt: now });
    await d.collection("convos").updateOne({ _id: r!._id }, { $set: { lastText: text, lastFrom: myId, lastMessageAt: now } });
    await notify(targetId, "wave", `${me.name} waved at you`, `/chat/${convoId}`, me._id);
  }
  return NextResponse.json({ convoId });
}
