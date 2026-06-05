import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { userDTO } from "@/lib/enrich";
import { acceptWave } from "@/lib/waves";

// Incoming waves for the viewer (people who want to connect, awaiting accept/ignore).
export async function GET() {
  const me = await getCurrentUser();
  if (!me) return fail("Sign in", 401);
  const cols = await db();
  const waves = await cols.waves.find({ toId: me._id!, status: "pending" }).sort({ createdAt: -1 }).limit(30).toArray();
  const fromIds = waves.map((w) => w.fromId);
  const froms = fromIds.length ? await cols.users.find({ _id: { $in: fromIds } }).toArray() : [];
  const byId = new Map(froms.map((u) => [u._id!.toString(), u]));
  return json({
    waves: waves.map((w) => {
      const u = byId.get(w.fromId.toString());
      return { id: w._id!.toString(), message: w.message, createdAt: w.createdAt, from: u ? userDTO(u, me) : null };
    }),
  });
}

// Send a wave (low-stakes intro). If they already waved you, this connects you.
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return fail("Sign in", 401);
  const b = await req.json().catch(() => ({}));
  if (!b.toUserId || !ObjectId.isValid(b.toUserId)) return fail("Who do you want to wave at?");
  const toId = new ObjectId(b.toUserId);
  if (toId.equals(me._id!)) return fail("You cannot wave at yourself");

  const cols = await db();
  const to = await cols.users.findOne({ _id: toId });
  if (!to) return fail("Person not found", 404);

  // Already connected?
  const dm = await cols.chats.findOne({ kind: "dm", memberIds: { $all: [me._id!, toId], $size: 2 } });
  if (dm) return json({ status: "connected", chatId: dm._id!.toString() });

  // They already waved at you -> accept and connect.
  const reverse = await cols.waves.findOne({ fromId: toId, toId: me._id!, status: "pending" });
  if (reverse) {
    const chatId = await acceptWave(cols, reverse._id!, toId, me._id!, reverse.message);
    return json({ status: "connected", chatId });
  }

  // Already waved at them?
  const existing = await cols.waves.findOne({ fromId: me._id!, toId, status: "pending" });
  if (existing) return json({ status: "sent" });

  const now = new Date();
  await cols.waves.insertOne({
    _id: new ObjectId(), fromId: me._id!, toId, message: String(b.message ?? "").trim() || undefined,
    status: "pending", createdAt: now,
  });
  await cols.notifications.insertOne({
    _id: new ObjectId(), userId: toId, kind: "wave", text: `${me.name} waved at you`, href: "/chats", read: false, createdAt: now,
  });
  return json({ status: "sent" }, { status: 201 });
}
