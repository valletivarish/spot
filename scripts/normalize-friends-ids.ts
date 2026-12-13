// One-off: older seeds stored plan rsvps[].userId, group members[].userId and room participants
// as ObjectIds. The app writes, $pulls and counts them by string, so leaving a seeded plan or
// group silently did nothing and You stats were off. Converts them to strings (one row per user).
// Also tidies Friends data the UI reads as-is: seeded group descriptions ("tue & thu at 19:00")
// and old "X waved at you" notes that have no actorId (no avatar) and a dead /chats link.
// Run: npx tsx scripts/normalize-friends-ids.ts
import { MongoClient, ObjectId } from "mongodb";

const s = (v: unknown) => (v instanceof ObjectId ? String(v) : String(v));

/** Same user twice (once as ObjectId, once as string): keep the first row. */
function dedupe<T extends { userId: unknown }>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.flatMap((r) => {
    const id = s(r.userId);
    if (seen.has(id)) return [];
    seen.add(id);
    return [{ ...r, userId: id }];
  });
}


async function main() {
  const c = new MongoClient(process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/spot");
  await c.connect();
  const d = c.db();
  let plans = 0;
  for await (const a of d.collection("activities").find({ $or: [{ "rsvps.userId": { $type: "objectId" } }, { organizerId: { $type: "objectId" } }] })) {
    await d.collection("activities").updateOne(
      { _id: a._id },
      { $set: { rsvps: dedupe((a.rsvps as { userId: unknown }[]) ?? []), ...(a.organizerId ? { organizerId: s(a.organizerId) } : {}) } },
    );
    plans++;
  }

  const FULL: Record<string, string> = { mon: "Mondays", tue: "Tuesdays", wed: "Wednesdays", thu: "Thursdays", fri: "Fridays", sat: "Saturdays", sun: "Sundays" };
  const clock = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
  };
  let groups = 0;
  for await (const g of d.collection("groups").find({})) {
    const set: Record<string, unknown> = {};
    const members = (g.members as { userId: unknown }[]) ?? [];
    if (members.some((m) => m.userId instanceof ObjectId)) set.members = dedupe(members);
    // "..., we meet tue & thu at 19:00. Show up..." -> "..., we meet Tuesdays and Thursdays at 7 pm. Show up..."
    const desc = String(g.description ?? "");
    const fixed = desc.replace(/we meet ([a-z &]+) at (\d{1,2}:\d{2})/, (_m, days: string, t: string) =>
      `we meet ${days.split(" & ").map((x) => FULL[x.trim()] ?? x).join(" and ")} at ${clock(t)}`,
    );
    if (fixed !== desc) set.description = fixed;
    if (Object.keys(set).length) {
      await d.collection("groups").updateOne({ _id: g._id }, { $set: set });
      groups++;
    }
  }

  let rooms = 0;
  for await (const v of d.collection("vibes").find({ participants: { $elemMatch: { $type: "objectId" } } })) {
    await d.collection("vibes").updateOne({ _id: v._id }, { $set: { participants: [...new Set(((v.participants as unknown[]) ?? []).map(s))] } });
    rooms++;
  }

  let waves = 0;
  for await (const n of d.collection("notifications").find({ kind: "wave", $or: [{ actorId: { $exists: false } }, { href: "/chats" }] })) {
    const name = String(n.text ?? "").replace(/ waved at you$/, "");
    const actor = n.actorId ? null : await d.collection("users").findOne({ name }, { projection: { _id: 1 } });
    await d.collection("notifications").updateOne({ _id: n._id }, { $set: { href: "/meet/chats", ...(actor ? { actorId: actor._id } : {}) } });
    waves++;
  }

  console.log(`plans fixed: ${plans}, groups fixed: ${groups}, rooms fixed: ${rooms}, wave notes fixed: ${waves}`);
  await c.close();
}

main();
