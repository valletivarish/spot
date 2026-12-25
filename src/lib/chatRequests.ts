import type { Db, Document, ObjectId } from "mongodb";
import { tiesOf, type Ties } from "./follows";
import { gateOf, REQUESTS_A_DAY, type ChatRequest, type Gate } from "./gate";
import { notify } from "./notify";

type Me = { _id?: unknown; name?: unknown; blockedIds?: unknown[] };

/** Friends, or the one being asked follows the one asking. */
const connected = (t: Ties, other: string, asker: string) => t.friends.has(other) || (asker === t.me ? t.followers : t.following).has(other);

export function gateIn(t: Ties, convo: Document): Gate {
  const r = convo.request as ChatRequest | undefined;
  const other = (convo.members as string[]).find((m) => m !== t.me)!;
  return gateOf(r, t.me, r ? connected(t, other, r.from) : false);
}
/** Only looks up who knows whom when there's an unanswered request. */
export async function gateFor(d: Db, me: Me, convo: Document): Promise<Gate> {
  const r = convo.request as ChatRequest | undefined;
  return !r || r.status === "accepted" ? "open" : gateIn(await tiesOf(d, me), convo);
}

/** The Friends chat between me and someone, made if there isn't one. A stranger's starts as a request. */
export async function openFriendsChat(d: Db, me: Me, targetId: string): Promise<Document> {
  const myId = String(me._id);
  const key = { members: [myId, targetId].sort(), kind: "friends" };
  const now = new Date();
  const request = connected(await tiesOf(d, me), targetId, myId) ? {} : { request: { from: myId, status: "pending", at: now } };
  await d.collection("convos").updateOne(key, { $setOnInsert: { ...key, createdAt: now, lastMessageAt: now, lastText: "", ...request } }, { upsert: true });
  // opened before, but nothing was ever said: whoever writes first is the one asking
  if (request.request) await d.collection("convos").updateOne({ ...key, lastText: "", "request.status": { $ne: "accepted" } }, { $set: request });
  return (await d.collection("convos").findOne(key))!;
}

const tooMany = async (d: Db, myId: string, except: ObjectId) =>
  (await d.collection("convos").countDocuments({ _id: { $ne: except }, "request.from": myId, "request.at": { $gte: new Date(Date.now() - 864e5) }, lastText: { $ne: "" } })) >= REQUESTS_A_DAY;
export const TOO_MANY = `You can message ${REQUESTS_A_DAY} new people a day. Try again tomorrow.`;

/** Call right before a wave: null if it may go. A wave doesn't use up the one message. */
export async function claimWave(d: Db, myId: string, convo: Document): Promise<string | null> {
  if (!convo.request) return null;
  if (await tooMany(d, myId, convo._id)) return TOO_MANY;
  await d.collection("convos").updateOne({ _id: convo._id }, { $set: { "request.at": new Date() } });
  return null;
}

/** Call right before saving a message: null if it may go, otherwise what to tell the sender. */
export async function claimSend(d: Db, me: Me, convo: Document, gate: Gate, otherId: string): Promise<string | null> {
  const myId = String(me._id);
  const id = String(convo._id);
  if (gate === "open") return null;
  if (gate === "asked") {
    await acceptRequest(d, me, convo, otherId); // replying is a yes
    return null;
  }
  const wait = "They haven't accepted your message yet";
  if (gate === "sent") return wait;
  if (await tooMany(d, myId, convo._id)) return TOO_MANY;
  // one winner, even if two messages are sent at the same moment
  const r = await d.collection("convos").updateOne({ _id: convo._id, "request.used": { $ne: true } }, { $set: { "request.used": true, "request.at": new Date() } });
  if (!r.modifiedCount) return wait;
  if (!convo.lastText) await notify(otherId, "request", `${me.name} wants to message you`, `/chat/${id}`, myId); // a wave already told them
  return null;
}

export async function acceptRequest(d: Db, me: Me, convo: Document, otherId: string) {
  const r = await d.collection("convos").updateOne({ _id: convo._id, "request.from": otherId, "request.status": { $ne: "accepted" } }, { $set: { "request.status": "accepted" } });
  if (r.modifiedCount) await notify(otherId, "request", `${me.name} accepted your message`, `/chat/${convo._id}`, String(me._id));
}
