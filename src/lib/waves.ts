import { ObjectId } from "mongodb";
import { getDb } from "./db";
import type { db } from "./collections";

type Cols = Awaited<ReturnType<typeof db>>;

// Accepting a wave opens the gated 1:1 DM chat, seeds the opener message, and
// marks the wave accepted. This is the only path to a DM (no cold DMs).
// The chat lives in cols.chats (kind "dm") for listing/membership, but its
// messages use the shared chatMessages system keyed "dm_<chatId>" so the existing
// chat UI renders it with no special-casing on the message store.
export async function acceptWave(cols: Cols, waveId: ObjectId, fromId: ObjectId, toId: ObjectId, message?: string) {
  const existing = await cols.chats.findOne({ kind: "dm", memberIds: { $all: [fromId, toId], $size: 2 } });
  const now = new Date();
  let chatId: ObjectId;
  if (existing) {
    chatId = existing._id!;
  } else {
    const chat = { _id: new ObjectId(), kind: "dm" as const, memberIds: [fromId, toId], lastMessageAt: now, createdAt: now };
    await cols.chats.insertOne(chat);
    const d = await getDb();
    await d.collection("chatMessages").insertOne({ chatKey: `dm_${chat._id.toString()}`, authorId: fromId, text: message?.trim() || "Waved to say hi.", createdAt: now });
    chatId = chat._id;
  }
  await cols.waves.updateOne({ _id: waveId }, { $set: { status: "accepted", chatId, respondedAt: now } });
  return chatId.toString();
}
