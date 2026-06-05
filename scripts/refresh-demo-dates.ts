/**
 * Keeps demo activity dates fresh without a destructive re-seed. Spreads every
 * activity across today..+9 days at sensible IST times, bumping anything already
 * past so plans stay joinable. Run any time the demo data has gone stale:
 *   pnpm tsx scripts/refresh-demo-dates.ts
 */
import { getDb } from "../src/lib/db";

const IST = 5.5 * 3600e3;

async function main() {
  const d = await getDb();
  const now = Date.now();
  const istMid = Math.floor((now + IST) / 86400e3) * 86400e3 - IST; // start of today, IST
  const slots = [7, 8, 9, 10, 11, 17, 18, 19, 20]; // fallback IST hours
  const acts = await d.collection("activities").find({}).sort({ _id: 1 }).toArray();

  let n = 0;
  for (let i = 0; i < acts.length; i++) {
    const a = acts[i];
    const ist = new Date(+new Date(a.startAt) + IST);
    const h = ist.getUTCHours();
    const hour = h >= 6 && h <= 22 ? h : slots[i % slots.length];
    const min = ist.getUTCMinutes();
    let start = istMid + (i % 10) * 86400e3 + hour * 3600e3 + min * 60e3;
    if (start < now + 30 * 60e3) start += 86400e3; // keep it in the future
    await d.collection("activities").updateOne({ _id: a._id }, { $set: { startAt: new Date(start) } });
    n++;
  }
  console.log(`refreshed ${n} activities across today..+9 days (IST times preserved)`);
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
