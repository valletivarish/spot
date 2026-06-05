import { ObjectId } from "mongodb";
import type { db } from "./collections";

type Cols = Awaited<ReturnType<typeof db>>;

// Accepting a wave opens the gated 1:1 DM chat, seeds the opener message, and
// marks the wave accepted. This is the only path to a DM (no cold DMs).
export async function acceptWave(cols: Cols, waveId: ObjectId, fromId: ObjectId, toId: ObjectId, message?: string) {
  // Reuse an existing DM if somehow present.
  const existing = await cols.chats.findOne({ kind: "dm", memberIds: { $all: [fromId, toId], $size: 2 } });
  const now = new Date();
  let chatId: ObjectId;
  if (existing) {
    chatId = existing._id!;
  } else {
    const chat = { _id: new ObjectId(), kind: "dm" as const, memberIds: [fromId, toId], lastMessageAt: now, createdAt: now };
    await cols.chats.insertOne(chat);
    await cols.messages.insertOne({ _id: new ObjectId(), chatId: chat._id, authorId: fromId, text: message?.trim() || "Waved to say hi.", createdAt: now });
    chatId = chat._id;
  }
  await cols.waves.updateOne({ _id: waveId }, { $set: { status: "accepted", chatId, respondedAt: now } });
  return chatId.toString();
}
