import { ObjectId, type Db } from "mongodb";
import { hiddenFor } from "./dating";
import { friendsOf } from "./friends";

// Following is one way and lighter than being friends. A public account can be followed right away;
// a private one has to say yes first ("pending" until then).
export type Follow = { _id: string; from: string; to: string; status: "accepted" | "pending"; createdAt: Date };
export type FollowStatus = "none" | "following" | "requested";
export const follows = (d: Db) => d.collection<Follow>("follows");
export const followId = (from: string, to: string) => `${from}:${to}`;
export const followStatus = (f: Pick<Follow, "status"> | null | undefined): FollowStatus => (!f ? "none" : f.status === "accepted" ? "following" : "requested");

export type Ties = { me: string; friends: Set<string>; following: Set<string>; followers: Set<string>; hidden: Set<string> };
export async function tiesOf(d: Db, me: { _id?: unknown; blockedIds?: unknown[] }): Promise<Ties> {
  const id = String(me._id);
  const [friends, rows, hidden] = await Promise.all([friendsOf(d, [id]), follows(d).find({ status: "accepted", $or: [{ from: id }, { to: id }] }).toArray(), hiddenFor(d, me)]);
  return {
    me: id,
    friends: friends.get(id) ?? new Set(),
    following: new Set(rows.filter((r) => r.from === id).map((r) => r.to)),
    followers: new Set(rows.filter((r) => r.to === id).map((r) => r.from)),
    hidden,
  };
}
/** Friends, or you follow each other. This is who sees your stories. */
export const closeTo = (t: Ties) => new Set([...t.friends, ...[...t.following].filter((x) => t.followers.has(x))]);

/** Going public answers yes to everyone who was waiting. */
export const acceptAll = (d: Db, to: string) => follows(d).updateMany({ to, status: "pending" }, { $set: { status: "accepted" } });

export const asIds = (ids: Iterable<string>) => [...ids].filter((x) => ObjectId.isValid(x)).map((x) => new ObjectId(x));
