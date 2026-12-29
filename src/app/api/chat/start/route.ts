import { openFriendsChat } from "@/lib/chatRequests";
import { convoFor } from "@/lib/convoFor";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { hiddenFor } from "@/lib/dating";

// Open (or create) a conversation with someone. A pair can have a dating thread
// and a friends thread independently, so the key is members + kind.
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { targetId: raw, kind } = (await req.json().catch(() => null)) ?? {};
  const targetId = cleanId(raw);
  if (!targetId || targetId === String(me._id) || (kind !== "dating" && kind !== "friends")) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const d = await getDb();
  if (!(await d.collection("users").findOne({ _id: new ObjectId(targetId) }, { projection: { _id: 1 } }))) return NextResponse.json({ error: "not found" }, { status: 404 });
  if ((await hiddenFor(d, me)).has(targetId)) return NextResponse.json({ error: "blocked" }, { status: 403 });
  // a dating chat is only for a match, and only while both of you are in Dating
  if (kind === "dating") {
    if (!me.datingJoinedAt) return NextResponse.json({ error: "not a match" }, { status: 403 });
    const [them, match] = await Promise.all([
      d.collection("users").findOne({ _id: new ObjectId(targetId), datingJoinedAt: { $exists: true } }, { projection: { _id: 1 } }),
      d.collection("datingMatches").findOne({ pair: { $all: [String(me._id), targetId] } }, { projection: { _id: 1 } }),
    ]);
    if (!them || !match) return NextResponse.json({ error: "not a match" }, { status: 403 });
  }
  if (kind === "friends") return NextResponse.json({ convoId: String((await openFriendsChat(d, me, targetId))._id) });
  const convo = await convoFor(d, String(me._id), targetId, "dating");
  return NextResponse.json({ convoId: String(convo._id) });
}
