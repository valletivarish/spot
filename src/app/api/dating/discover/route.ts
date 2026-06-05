import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/collections";
import { json } from "@/lib/api";
import { userDTO } from "@/lib/enrich";
import { distanceKm } from "@/lib/utils";

// The dating discover stack: nearby people, nearest first, excluding yourself and
// anyone you've already passed, liked or matched with. Honours the "seeking" filter.
export async function GET() {
  const me = await getCurrentUser();
  if (!me) return json({ candidates: [] });
  const cols = await db();
  const myId = me._id!.toString();

  const [waves, dms] = await Promise.all([
    cols.waves.find({ fromId: me._id! }).project({ toId: 1 }).toArray(),
    cols.chats.find({ kind: "dm", memberIds: me._id! }).project({ memberIds: 1 }).toArray(),
  ]);
  const exclude = new Set<string>([myId, ...(me.passedIds ?? []).map((id) => id.toString())]);
  for (const w of waves) exclude.add(w.toId.toString());
  for (const c of dms) for (const m of c.memberIds) exclude.add(m.toString());

  const filter: Record<string, unknown> = { _id: { $ne: me._id } };
  if (me.city) filter.city = me.city;
  if (me.seeking === "women") filter.gender = "female";
  else if (me.seeking === "men") filter.gender = "male";

  const docs = await cols.users.find(filter).limit(80).toArray();
  const vloc = me.location?.coordinates as [number, number] | undefined;
  const candidates = docs
    .filter((u) => !exclude.has(u._id!.toString()))
    .map((u) => ({
      ...userDTO(u, me),
      datingBio: u.datingBio,
      age: u.age,
      distanceKm: vloc && u.location ? distanceKm(vloc, u.location.coordinates as [number, number]) : undefined,
    }))
    .sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9))
    .slice(0, 20);

  return json({ candidates });
}
