import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { portraitFor } from "@/lib/photos";
import { getDb } from "@/lib/db";
import { sendDueReminders } from "@/lib/checkin";

// Inbox activity for the signed-in user. GET ?count=1 returns only { unread } for the header bell.
export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const cols = await db();
  // plans you're in that start within two hours (the header asks for the count on every screen)
  await sendDueReminders(await getDb(), String(me._id)).catch(() => 0);
  // Friends inbox: dating matches stay in the Dating world.
  const mine = { userId: new ObjectId(String(me._id)), kind: { $ne: "match" } };
  const unread = await cols.notifications.countDocuments({ ...mine, read: false });
  if (new URL(req.url).searchParams.get("count")) return NextResponse.json({ unread });

  const rows = await cols.notifications.find(mine).sort({ createdAt: -1 }).limit(50).toArray();
  const actorIds = [...new Set(rows.flatMap((n) => (n.actorId ? [String(n.actorId)] : [])))];
  const actors = await cols.users.find({ _id: { $in: actorIds.map((a) => new ObjectId(a)) } }).toArray();
  const byId = new Map(actors.map((u) => [String(u._id), u]));

  const items = rows.map((n) => {
    const u = n.actorId ? byId.get(String(n.actorId)) : undefined;
    return {
      id: String(n._id),
      kind: n.kind,
      text: n.text,
      href: n.href ?? null,
      read: n.read,
      createdAt: n.createdAt,
      ...(u ? { actor: { name: u.name, photo: portraitFor(u.avatarSeed ?? String(u._id), u.gender) } } : {}),
    };
  });
  return NextResponse.json({ items, unread });
}

// Mark read: { ids: string[] } or { all: true }.
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const mine = { userId: new ObjectId(String(me._id)), kind: { $ne: "match" }, read: false };
  const cols = await db();
  if (body.all === true) {
    await cols.notifications.updateMany(mine, { $set: { read: true } });
  } else if (Array.isArray(body.ids)) {
    const ids = body.ids.filter((x: unknown) => typeof x === "string" && ObjectId.isValid(x)).slice(0, 100);
    if (!ids.length) return NextResponse.json({ error: "nothing to mark" }, { status: 400 });
    await cols.notifications.updateMany({ ...mine, _id: { $in: ids.map((x: string) => new ObjectId(x)) } }, { $set: { read: true } });
  } else {
    return NextResponse.json({ error: "send ids or all" }, { status: 400 });
  }
  return NextResponse.json({ ok: true, unread: await cols.notifications.countDocuments({ userId: mine.userId, kind: mine.kind, read: false }) });
}
