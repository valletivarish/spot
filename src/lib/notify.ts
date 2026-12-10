import { ObjectId } from "mongodb";
import { db } from "./collections";

type AnyId = string | ObjectId;
const oid = (x: AnyId) => (typeof x === "string" ? new ObjectId(x) : x);

/** Drops a row into someone's Inbox activity. Never throws, and never tells you about your own action. */
export async function notify(userId: AnyId, kind: string, text: string, href?: string, actorId?: AnyId): Promise<void> {
  try {
    if (actorId && String(actorId) === String(userId)) return;
    const cols = await db();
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
