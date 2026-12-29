import type { Db } from "mongodb";
import { convoIdFor } from "./convoFor";

/**
 * Friends: a two-way connection that starts as a request and becomes a friendship once accepted.
 * One document per pair in `friendships`, keyed by the two ids sorted, so a pair can never
 * hold two requests at once.
 */
export type FriendStatus = "none" | "friends" | "sent" | "received";

export interface Friendship {
  members: [string, string]; // sorted user ids
  requesterId: string;
  status: "pending" | "accepted";
  createdAt: Date;
  respondedAt?: Date;
}

export const pairOf = (a: string, b: string) => [a, b].sort() as [string, string];
/** One id per pair, so two requests at the same moment can only make one row. Older rows keep the id they had, so look rows up by `members`, not by this. */
export const friendshipIdFor = (members: string[]) => convoIdFor(members, "friendship");

/** Where I stand with someone, seen from my side. */
export function statusFor(f: Pick<Friendship, "status" | "requesterId"> | null | undefined, myId: string): FriendStatus {
  if (!f) return "none";
  if (f.status === "accepted") return "friends";
  return f.requesterId === myId ? "sent" : "received";
}

/** Every connection I have, as other person's id → status. */
export async function friendMap(d: Db, myId: string): Promise<Map<string, FriendStatus>> {
  const docs = await d.collection<Friendship>("friendships").find({ members: myId }).toArray();
  const out = new Map<string, FriendStatus>();
  for (const f of docs) {
    const other = f.members[0] === myId ? f.members[1] : f.members[0];
    out.set(other, statusFor(f, myId));
  }
  return out;
}

/** Accepted friends of each given person, for "N mutual friends". */
export async function friendsOf(d: Db, ids: string[]): Promise<Map<string, Set<string>>> {
  const out = new Map<string, Set<string>>(ids.map((id) => [id, new Set<string>()]));
  if (!ids.length) return out;
  const docs = await d.collection<Friendship>("friendships").find({ status: "accepted", members: { $in: ids } }).toArray();
  for (const f of docs) {
    const [a, b] = f.members;
    out.get(a)?.add(b);
    out.get(b)?.add(a);
  }
  return out;
}

/** How many of my friends are also their friends. */
export function mutualCount(mine: Set<string>, theirs: Set<string> | undefined): number {
  if (!theirs) return 0;
  let n = 0;
  for (const id of theirs) if (mine.has(id)) n++;
  return n;
}

/** "Meera is going", "Meera and Rohit are going", "Meera + 2 friends going". */
export function friendsGoingLine(names: string[]): string | null {
  const [a, b, ...rest] = names;
  if (!a) return null;
  if (!b) return `${a} is going`;
  if (!rest.length) return `${a} and ${b} are going`;
  return `${a} + ${rest.length + 1} friends going`;
}
