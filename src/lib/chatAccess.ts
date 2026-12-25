import { ObjectId, type Db } from "mongodb";
import { CLOSE_MESSAGE, hiddenFor } from "./dating";

type Me = { _id?: unknown; blockedIds?: unknown[]; datingJoinedAt?: unknown };

/**
 * The convo, if I'm in it and neither of us blocked the other; otherwise an HTTP status to return.
 * A dating chat also needs both people still in Dating: leaving Dating ends its chats and calls.
 */
export async function convoFor(d: Db, me: Me, id: string) {
  if (!ObjectId.isValid(id)) return { status: 400 as const };
  const convo = await d.collection("convos").findOne({ _id: new ObjectId(id) });
  if (!convo) return { status: 404 as const };
  const myId = String(me._id);
  const members = convo.members as string[];
  if (!members.includes(myId)) return { status: 403 as const };
  const otherId = members.find((m) => m !== myId)!;
  if ((await hiddenFor(d, me)).has(otherId)) return { status: 403 as const };
  if (convo.kind === "dating") {
    if (!me.datingJoinedAt || !ObjectId.isValid(otherId)) return { status: 403 as const };
    const them = await d.collection("users").findOne({ _id: new ObjectId(otherId), datingJoinedAt: { $exists: true } }, { projection: { _id: 1 } });
    if (!them) return { status: 403 as const };
  }
  return { convo, myId, otherId };
}

/** Messages each person has typed, for the call unlock. */
export async function typedCounts(d: Db, convoId: string, myId: string, otherId: string) {
  // call logs, date invites and the goodbye message aren't conversation
  const typed = (fromId: string) =>
    d.collection("messages").countDocuments({ convoId, fromId, call: { $exists: false }, date: { $exists: false }, text: { $ne: CLOSE_MESSAGE } });
  const [mine, theirs] = await Promise.all([typed(myId), typed(otherId)]);
  return { mine, theirs };
}
