import { ObjectId, type Db } from "mongodb";
import { hiddenFor } from "./dating";

type Me = { _id?: unknown; blockedIds?: unknown[] };

/** The convo, if I'm in it and neither of us blocked the other; otherwise an HTTP status to return. */
export async function convoFor(d: Db, me: Me, id: string) {
  if (!ObjectId.isValid(id)) return { status: 400 as const };
  const convo = await d.collection("convos").findOne({ _id: new ObjectId(id) });
  if (!convo) return { status: 404 as const };
  const myId = String(me._id);
  const members = convo.members as string[];
  if (!members.includes(myId)) return { status: 403 as const };
  const otherId = members.find((m) => m !== myId)!;
  if ((await hiddenFor(d, me)).has(otherId)) return { status: 403 as const };
  return { convo, myId, otherId };
}
