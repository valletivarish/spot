import { createHash } from "node:crypto";
import { MongoServerError, ObjectId, type Db, type Document } from "mongodb";

/** One id per pair and kind, so two requests at the same moment can only ever make one chat. */
export const convoIdFor = (members: string[], kind: string) =>
  new ObjectId(createHash("sha256").update([...members].sort().join(":") + ":" + kind).digest("hex").slice(0, 24));

/** The chat between two people, made if there isn't one. Older chats keep the id they had. */
export async function convoFor(d: Db, a: string, b: string, kind: "friends" | "dating", extra: Document = {}): Promise<Document> {
  const key = { members: [a, b].sort(), kind };
  const now = new Date();
  try {
    await d.collection("convos").updateOne(key, { $setOnInsert: { _id: convoIdFor(key.members, kind), ...key, createdAt: now, lastMessageAt: now, lastText: "", ...extra } }, { upsert: true });
  } catch (e) {
    if (!(e instanceof MongoServerError && e.code === 11000)) throw e; // the other request made it first
  }
  return (await d.collection("convos").findOne(key))!;
}
