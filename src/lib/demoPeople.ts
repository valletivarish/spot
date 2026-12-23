import { ObjectId, type Db } from "mongodb";
import { isDemoSeed } from "./photos";
import { hashString } from "./utils";
import { FIELDS, WORK_KINDS } from "./work";
import { datingAgeOf } from "./dating";

/** Fills in what newer features ask for (date of birth, public or private, what they do) for demo people who lack it. Real people are never touched. */
export async function fillDemoPeople(d: Db): Promise<number> {
  const all = await d.collection("users").find({}, { projection: { avatarSeed: 1, age: 1, phone: 1, dob: 1 } }).sort({ _id: 1 }).toArray();
  const demo = all.filter((u) => isDemoSeed(u.avatarSeed));
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  for (const u of demo) {
    if (u.dob) continue;
    const h = hashString(String(u.avatarSeed));
    const [m, day] = [1 + (h % 12), 1 + (h % 28)];
    const had = now.getMonth() + 1 > m || (now.getMonth() + 1 === m && now.getDate() >= day);
    const year = now.getFullYear() - (datingAgeOf(u) ?? 26) - (had ? 0 : 1); // so the age stays what it was
    await d.collection("users").updateOne(
      { _id: new ObjectId(String(u._id)) },
      {
        $set: {
          dob: `${year}-${two(m)}-${two(day)}`,
          privacy: h % 4 === 0 ? "private" : "public",
          workKind: WORK_KINDS[h % WORK_KINDS.length].id,
          fields: [...new Set([FIELDS[h % FIELDS.length].id, FIELDS[(h >> 4) % 3].id])],
        },
      },
    );
  }
  return demo.length;
}
