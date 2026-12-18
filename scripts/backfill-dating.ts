/**
 * One-off, after Dating became opt-in: people who were already using Dating keep it.
 * "Using" means they sent a like, have a match or wrote dating prompts, and are 18+.
 * Everyone else stays friends-only until they join from Settings. Safe to run twice.
 * Run with: pnpm backfill:dating
 */
import { ObjectId } from "mongodb";
import { getDb } from "../src/lib/db";
import { datingAgeOf } from "../src/lib/dating";

async function main() {
  const d = await getDb();
  const [likers, matches, prompted] = await Promise.all([
    d.collection("datingLikes").distinct("fromId"),
    d.collection("datingMatches").distinct("pair"),
    d.collection("users").distinct("_id", { "datingPrompts.0": { $exists: true } }),
  ]);
  const ids = [...new Set([...likers, ...matches, ...prompted].map(String))].filter((x) => ObjectId.isValid(x));
  const candidates = await d
    .collection("users")
    .find({ _id: { $in: ids.map((x) => new ObjectId(x)) }, datingJoinedAt: { $exists: false }, datingOff: { $ne: true } })
    .toArray();
  const keep = candidates.filter((u) => (datingAgeOf(u) ?? 0) >= 18 && typeof u.gender === "string" && u.gender !== "");
  if (keep.length) {
    await d.collection("users").updateMany({ _id: { $in: keep.map((u) => u._id) } }, { $set: { datingJoinedAt: new Date() } });
  }
  console.log(`Dating backfill: ${keep.length} of ${candidates.length} past daters kept in Dating`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
