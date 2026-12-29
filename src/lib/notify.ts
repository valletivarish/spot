import { ObjectId } from "mongodb";
import { db } from "./collections";

type AnyId = string | ObjectId;
const oid = (x: AnyId) => (typeof x === "string" ? new ObjectId(x) : x);

/** Drops a row into someone's Inbox activity. Never throws, and never tells you about your own action, or about anyone when either of you blocked the other. */
export async function notify(userId: AnyId, kind: string, text: string, href?: string, actorId?: AnyId): Promise<void> {
  try {
    if (actorId && String(oid(actorId)) === String(oid(userId))) return;
    const cols = await db();
    if (actorId) {
      const [u, a] = [oid(userId), oid(actorId)];
      const has = (id: ObjectId) => ({ blockedIds: { $in: [String(id), id] as ObjectId[] } }); // saved as text, whatever the type says
      if (await cols.users.findOne({ $or: [{ _id: u, ...has(a) }, { _id: a, ...has(u) }] }, { projection: { _id: 1 } })) return; // two lookups by _id
    }
    await cols.notifications.insertOne({
      userId: oid(userId),
      kind,
      text,
      ...(href ? { href } : {}),
      ...(actorId ? { actorId: oid(actorId) } : {}),
      read: false,
      createdAt: new Date(),
    });
  } catch (e) {
    console.error("notify failed", e);
  }
}
