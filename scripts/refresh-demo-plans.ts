/**
 * Demo plans age out: a week after `pnpm seed`, Home is empty. This rolls expired demo plans
 * forward by whole weeks (same weekday and time) without wiping anything, unlike re-seeding.
 *
 * Only plans hosted by seed accounts where every RSVP is a seed account, and that have no
 * memories, are moved. Anything a real sign-up joined or hosted stays exactly as it is.
 *
 *   pnpm demo:refresh            move them
 *   pnpm demo:refresh --dry-run  just count
 */
import { ObjectId } from "mongodb";
import { getDb } from "../src/lib/db";
import { fillDemoPeople } from "../src/lib/demoPeople";
import { signUpDemo } from "../src/lib/tableDemo";
import { fillAddaDemo } from "../src/lib/addaDemo";
import { isDemoPhone, rollForward } from "../src/lib/rollForward";
import { isDemoSeed } from "../src/lib/photos";

async function main() {
  const dry = process.argv.includes("--dry-run");
  const d = await getDb();
  const now = new Date();
  const users = await d.collection("users").find({}, { projection: { phone: 1, avatarSeed: 1 } }).toArray();
  // the number range alone could be a real person's: they must have a demo name seed too
  const demo = new Set(users.filter((u) => isDemoPhone(u.phone) && isDemoSeed(u.avatarSeed)).map((u) => String(u._id)));
  const withMemories = new Set((await d.collection("recaps").distinct("activityId")).map(String));

  const past = await d.collection("activities").find({ status: "active", startAt: { $lt: now } }).toArray();
  let moved = 0;
  let kept = 0;
  for (const a of past) {
    const rsvps = (a.rsvps ?? []) as { userId: unknown }[];
    const allDemo = demo.has(String(a.organizerId)) && rsvps.every((r) => demo.has(String(r.userId)));
    if (!allDemo || withMemories.has(String(a._id))) {
      kept++;
      continue;
    }
    const startAt = rollForward(new Date(a.startAt), now);
    if (!dry) await d.collection("activities").updateOne({ _id: new ObjectId(String(a._id)) }, { $set: { startAt } });
    moved++;
  }
  console.log(`${dry ? "Would move" : "Moved"} ${moved} demo plans forward; left ${kept} alone (real people in them, or memories).`);
  if (!dry) await fillDemoPeople(d);
  if (!dry) await fillAddaDemo(d);
  if (!dry) console.log(`${await signUpDemo(d)} demo people are in for this week's Saturday Table.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
