import type { Db, ObjectId } from "mongodb";

type Member = { userId: string; role: string };

/** Takes someone out of a group. If that leaves nobody running it, the member who has been there longest takes over, in the same write. */
const LEAVE = (userId: string) => [
  { $set: { members: { $filter: { input: "$members", cond: { $ne: [{ $toString: "$$this.userId" }, userId] } } } } },
  { $set: { heir: { $cond: [{ $in: ["admin", "$members.role"] }, null, { $first: { $sortArray: { input: "$members", sortBy: { joinedAt: 1 } } } }] } } },
  { $set: { members: { $map: { input: "$members", in: { $cond: [{ $eq: ["$$this.userId", "$heir.userId"] }, { $mergeObjects: ["$$this", { role: "admin" }] }, "$$this"] } } } } },
  { $unset: "heir" },
];

/**
 * Leaves a group: promotes the longest member when the last admin goes, and closes the group when nobody is left.
 * Safe to call again (a group they are no longer in is left alone). Returns who now runs it, if that changed.
 */
export async function leaveGroup(d: Db, groupId: ObjectId, userId: string, before?: Member[]): Promise<{ heir: string | null; closed: boolean }> {
  const g = before ? { members: before } : await d.collection("groups").findOne({ _id: groupId }, { projection: { members: 1 } });
  const was = ((g?.members as Member[]) ?? []);
  if (!was.some((m) => String(m.userId) === userId)) return { heir: null, closed: false };
  const after = await d.collection("groups").findOneAndUpdate({ _id: groupId }, LEAVE(userId), { returnDocument: "after" });
  const left = (after?.members as Member[]) ?? [];
  // the last one out closes it. If someone joined this very moment, it isn't empty and stays
  const closed = !left.length && (await d.collection("groups").deleteOne({ _id: groupId, members: { $size: 0 } })).deletedCount > 0;
  const heir = left.find((m) => m.role === "admin" && was.some((x) => String(x.userId) === String(m.userId) && x.role !== "admin"));
  return { heir: heir ? String(heir.userId) : null, closed };
}
