import { ObjectId, type Db } from "mongodb";

type Who = { _id?: unknown; city?: unknown; createdAt?: unknown; cityRank?: { city?: string; rank?: number } };

/**
 * Your place among the people who joined your city (1 = first). The first time it is asked it is worked out and saved
 * in one write that only happens once, so it never moves afterwards, whoever joins, leaves or deletes later.
 * Someone who has since moved to another city gets a live count for that city, which isn't saved.
 */
export async function cityRank(d: Db, me: Who): Promise<number> {
  const city = typeof me.city === "string" ? me.city : "";
  if (!city || !me._id) return 0;
  if (me.cityRank?.city === city && me.cityRank.rank) return me.cityRank.rank;
  const at = (me.createdAt as Date | undefined) ?? new Date();
  const rank = (await d.collection("users").countDocuments({ city, createdAt: { $lt: at } })) + 1;
  if (me.cityRank?.rank) return rank; // earned in another city
  const _id = new ObjectId(String(me._id));
  // only the first writer wins; everyone else reads what was saved
  await d.collection("users").updateOne({ _id, cityRank: { $exists: false } }, { $set: { cityRank: { city, rank } } });
  const saved = (await d.collection("users").findOne({ _id }, { projection: { cityRank: 1 } }))?.cityRank as { city?: string; rank?: number } | undefined;
  return saved?.city === city && saved.rank ? saved.rank : rank;
}
