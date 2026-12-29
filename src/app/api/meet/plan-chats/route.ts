import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { hiddenFor } from "@/lib/dating";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { coverFor } from "@/lib/covers";
import { chatModeOf } from "@/lib/planChat";

// Group chats of the plans you're going to or hosting, for the Inbox. Plans drop off a day after they end.
export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const myId = String(me._id);
  const d = await getDb();
  const plans = await d
    .collection("activities")
    .find(
      {
        startAt: { $gte: new Date(Date.now() - 36 * 3600e3) },
        $or: [{ organizerId: { $in: [myId, new ObjectId(myId)] } }, { rsvps: { $elemMatch: { userId: myId, status: "in" } } }],
      },
      { projection: { title: 1, category: 1, coverSeed: 1, startAt: 1, chatMode: 1, chatLastAt: 1, organizerId: 1 } },
    )
    .sort({ startAt: 1 })
    .limit(20)
    .toArray();
  const open = plans.filter((p) => chatModeOf(p) !== "off" || String(p.organizerId) === myId);
  const hidden = [...(await hiddenFor(d, me))];
  const last = await Promise.all(
    open.map((p) =>
      d
        .collection("planMessages")
        .find({ planId: String(p._id), system: { $ne: true }, removed: { $ne: true }, hidden: { $ne: true }, fromId: { $nin: hidden } })
        .sort({ createdAt: -1 })
        .limit(1)
        .next(),
    ),
  );
  const chats = open.map((p, i) => ({
    id: String(p._id),
    title: p.title as string,
    startAt: new Date(p.startAt as Date).toISOString(),
    cover: coverFor(p.category as string, (p.coverSeed as string) ?? String(p._id)),
    lastText: (last[i]?.text as string) ?? "",
    lastMine: last[i] ? String(last[i]!.fromId) === myId : false,
    lastAt: last[i] ? new Date(last[i]!.createdAt as Date).toISOString() : null,
  }));
  // most recent conversation first, quiet ones after in date order
  chats.sort((a, b) => (b.lastAt ? +new Date(b.lastAt) : 0) - (a.lastAt ? +new Date(a.lastAt) : 0));
  return NextResponse.json({ chats });
}
