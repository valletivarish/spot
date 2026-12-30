import { createHash } from "node:crypto";
import { ObjectId, type Db } from "mongodb";
import { closesAt, eveningTitle, mutualPairs, nextGroups, slotsAfter } from "./again";
import { findClash } from "./clash";
import { friendshipIdFor, pairOf } from "./friends";
import { notify } from "./notify";
import { TABLE_MINS, pairKey, roundAt } from "./table";
import { apartOf, tables, usersOf, type Table } from "./tableDraw";
import { womenOnlyBlock } from "./womenOnly";

// Asks, collects and settles "who would you see again?". No scheduler, like the draw: whoever from the table opens Spot
// first after a deadline sets it off, and each step is safe to start twice.

export type AgainVote = { _id: string; tableId: string; userId: string; picks: string[]; times: string[]; company: boolean; at: Date };
export const againVotes = (d: Db) => d.collection<AgainVote>("tableAgain");
const SHOWN_MS = 9 * 864e5;

/** When a table's evening ended. A Saturday table's round says so; later evenings carry their own time. */
export const endOf = (t: Pick<Table, "round" | "endsAt">) => t.endsAt ?? roundAt(new Date(`${t.round}T06:00:00Z`)).endsAt;

/** Who was going, by the plan itself: people who left it aren't asked, or asked about. */
async function present(d: Db, t: Table): Promise<string[]> {
  const a = await d.collection("activities").findOne({ _id: t.planId, status: { $ne: "cancelled" } }, { projection: { rsvps: 1 } });
  const inIds = new Set(((a?.rsvps as { userId: string; status: string }[]) ?? []).filter((r) => r.status === "in").map((r) => String(r.userId)));
  return t.memberIds.filter((x) => inIds.has(x));
}

/** The last evening I was at that is over, if it's recent, with everyone who was there. */
export async function lastEvening(d: Db, userId: string, now: Date): Promise<{ t: Table; ids: string[] } | null> {
  const mine = await tables(d).find({ memberIds: userId, revealedAt: { $gte: new Date(+now - 2 * SHOWN_MS) }, cancelledAt: { $exists: false } }).toArray();
  const over = mine.filter((t) => +endOf(t) <= +now && +now - +endOf(t) < SHOWN_MS).sort((a, b) => +endOf(b) - +endOf(a));
  for (const t of over) {
    const ids = await present(d, t);
    if (ids.includes(userId) && ids.length > 1) return { t, ids };
  }
  return null;
}

/** Tells everyone at the table, once, that the question is open. */
export async function askTable(d: Db, t: Table, ids: string[], now: Date) {
  if (t.askedAt || t.againAt || now >= closesAt(endOf(t))) return;
  if (!(await tables(d).updateOne({ _id: t._id, askedAt: { $exists: false } }, { $set: { askedAt: now } })).modifiedCount) return;
  for (const id of ids) await notify(id, "table", "Who from your table would you see again? Only you can see your picks", "/meet/table");
}

const planIdOf = (key: string) => new ObjectId(createHash("sha256").update(key).digest("hex").slice(0, 24)); // the same id if this runs twice
const when = (x: Date) => new Intl.DateTimeFormat("en-IN", { weekday: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(x).replace(":00", "");

/** Settles the picks once time is up or everyone has answered. Then the picks are deleted: what wasn't mutual is gone for good. */
export async function settleTable(d: Db, t: Table, ids: string[], now: Date): Promise<boolean> {
  if (t.againAt) return true;
  const votes = await againVotes(d).find({ tableId: t._id, userId: { $in: ids } }).toArray();
  const close = closesAt(endOf(t));
  if (now < close && votes.length < ids.length) return false;
  // one at a time; a run that died half way is picked up after a minute
  const claim = await tables(d).updateOne({ _id: t._id, againAt: { $exists: false }, $or: [{ againClaim: { $exists: false } }, { againClaim: { $lt: new Date(+now - 60_000) } }] }, { $set: { againClaim: now } });
  if (!claim.modifiedCount) return false;

  const users = await usersOf(d, ids);
  const apart = apartOf(users);
  const slots = slotsAfter(close).filter((s) => s > now);
  const ready = [];
  for (const v of votes) {
    const u = users.get(v.userId);
    if (!u) continue;
    // busy with something else since they ticked it? Then not that time
    const free = await Promise.all(slots.filter((s) => v.times.includes(s.toISOString())).map(async (s) => ((await findClash(d, v.userId, s, TABLE_MINS)) ? "" : s.toISOString())));
    ready.push({ id: v.userId, picks: v.picks, times: free.filter(Boolean), company: v.company, gender: u.gender === "female" && womenOnlyBlock(u as { gender?: unknown }) ? undefined : (u.gender as string | undefined) });
  }
  const pairs = mutualPairs(ready, apart);
  const groups = nextGroups(ready, slots.map((s) => s.toISOString()), apart);

  // a pick both ways makes you friends, so you can write to each other whatever happens next
  for (const p of pairs) {
    const [a, b] = p.split("|");
    const members = pairOf(a, b);
    await d.collection("friendships").updateOne({ members }, { $set: { status: "accepted", respondedAt: now }, $setOnInsert: { _id: friendshipIdFor(members) as never, members, requesterId: a, createdAt: now } }, { upsert: true });
  }
  const evening = (t.evening ?? 1) + 1;
  const root = t.root ?? t._id;
  for (const [i, g] of groups.entries()) {
    const key = `${root}+${evening}.${i}${t.evening ? `:${t._id}` : ""}`;
    const startAt = new Date(g.time);
    const planId = planIdOf(key);
    await d.collection("activities").updateOne({ _id: planId }, { $setOnInsert: {
      title: eveningTitle(evening), description: "You all picked each other. No table is booked, so whoever gets there first grabs one. Somewhere better in mind? Say so in the chat.",
      category: "cafe", coverSeed: "saturday-table", organizerId: null, tableId: key,
      venueName: t.venue?.name ?? "", neighborhood: t.venue?.area ?? "", city: t.city, location: t.venue?.location ?? null,
      startAt, durationMins: TABLE_MINS, capacity: g.ids.length, skillLevel: "all-levels", womenOnly: t.womenOnly,
      access: "private", recurrence: "once", status: "active", createdAt: now, groupId: null,
      rsvps: g.ids.map((userId) => ({ userId, status: "in", at: now })),
    } }, { upsert: true });
    await tables(d).updateOne({ _id: key }, { $setOnInsert: { round: `evening-${evening}`, city: t.city, memberIds: g.ids, womenOnly: t.womenOnly, venue: t.venue, planId, createdAt: now, revealedAt: now, endsAt: new Date(+startAt + TABLE_MINS * 6e4), evening, root, parent: t._id } }, { upsert: true });
  }
  await tables(d).updateOne({ _id: t._id }, { $set: { againAt: now, againPairs: pairs }, $unset: { againClaim: "" } });
  await againVotes(d).deleteMany({ tableId: t._id });

  const name = (id: string) => String(users.get(id)?.name ?? "Someone").split(" ")[0];
  for (const [i, g] of groups.entries())
    for (const id of g.ids) await notify(id, "table", `You're meeting again: ${when(new Date(g.time))} with ${g.ids.filter((x) => x !== id).map(name).join(", ")}`, `/meet/plans/${planIdOf(`${root}+${evening}.${i}${t.evening ? `:${t._id}` : ""}`)}`);
  const together = new Set(groups.flatMap((g) => g.ids.flatMap((a) => g.ids.filter((b) => a < b).map((b) => pairKey(a, b)))));
  for (const p of pairs.filter((x) => !together.has(x))) {
    const [a, b] = p.split("|");
    for (const [x, y] of [[a, b], [b, a]]) await notify(x, "friend", `${name(y)} wants to meet you again too. You're friends on Spot now`, `/meet/people/${y}`, y);
  }
  return true; // someone with no match isn't sent anything: that would be telling them
}
