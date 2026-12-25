import { tiesOf } from "@/lib/follows";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

// { unread }: Friends chats where the last message is theirs, for the Inbox tab badge.
// Same rule as the Inbox list's "waiting on your reply" (there are no read receipts yet).
export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const myId = String(me._id);
  const d = await getDb();
  // strangers waiting for a yes don't light up the tab
  const t = await tiesOf(d, me);
  const unread = await d.collection("convos").countDocuments({
    members: myId,
    kind: "friends",
    closed: { $ne: true },
    $or: [{ request: { $exists: false } }, { "request.status": "accepted" }, { "request.from": myId }, { members: { $in: [...t.friends, ...t.following] } }],
    lastFrom: { $exists: true, $nin: [myId, null] },
  });
  return NextResponse.json({ unread });
}
