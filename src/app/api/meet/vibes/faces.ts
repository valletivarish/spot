import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { portraitFor } from "@/lib/photos";

/** Real faces of the first few people in each room, so a room tile shows who is in it. */
export async function facesFor(participants: unknown[][], max = 4): Promise<string[][]> {
  const d = await getDb();
  const firstIds = participants.map((p) => p.slice(0, max).map(String));
  const all = [...new Set(firstIds.flat())].filter((x) => ObjectId.isValid(x));
  const users = await d
    .collection("users")
    .find({ _id: { $in: all.map((x) => new ObjectId(x)) } }, { projection: { avatarSeed: 1, gender: 1 } })
    .toArray();
  const byId = new Map(users.map((u) => [String(u._id), portraitFor((u.avatarSeed as string) ?? String(u._id), u.gender as string)]));
  return firstIds.map((ids) => ids.map((x) => byId.get(x) ?? portraitFor(x)));
}

/** Seeded topics are category ids ("box-cricket"); show them as words ("Box cricket"). */
export function prettyTopic(t: unknown): string {
  const s = typeof t === "string" ? t : "";
  return /^[a-z0-9-]+$/.test(s) ? (s.charAt(0).toUpperCase() + s.slice(1)).replace(/-/g, " ") : s;
}
