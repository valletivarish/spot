import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { FACE_FIELDS, initialsPhoto, photoOf } from "@/lib/photos";

/** Real faces of the first few people in each room, so a room tile shows who is in it. Leaves out `hidden` (blocked either way). */
export async function facesFor(participants: unknown[][], hidden: Set<string>, max = 4): Promise<string[][]> {
  const d = await getDb();
  const firstIds = participants.map((p) => p.map(String).filter((x) => !hidden.has(x)).slice(0, max));
  const all = [...new Set(firstIds.flat())].filter((x) => ObjectId.isValid(x));
  const users = await d
    .collection("users")
    .find({ _id: { $in: all.map((x) => new ObjectId(x)) } }, { projection: { ...FACE_FIELDS } })
    .toArray();
  const byId = new Map(users.map((u) => [String(u._id), photoOf(u)]));
  return firstIds.map((ids) => ids.map((x) => byId.get(x) ?? initialsPhoto("")));
}

/** How many different people wrote in each room in the last 30 minutes: who is here now, not everyone who ever posted. */
export async function activeNow(vibeIds: string[], minutes = 30): Promise<Map<string, number>> {
  if (!vibeIds.length) return new Map();
  const d = await getDb();
  const rows = await d
    .collection("vibeMessages")
    .aggregate([{ $match: { vibeId: { $in: vibeIds }, createdAt: { $gte: new Date(Date.now() - minutes * 6e4) } } }, { $group: { _id: { v: "$vibeId", u: "$fromId" } } }, { $group: { _id: "$_id.v", n: { $sum: 1 } } }])
    .toArray();
  return new Map(rows.map((r) => [String(r._id), r.n as number]));
}

/** Seeded topics are category ids ("box-cricket"); show them as words ("Box cricket"). */
export function prettyTopic(t: unknown): string {
  const s = typeof t === "string" ? t : "";
  return /^[a-z0-9-]+$/.test(s) ? (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, " ") : s;
}
