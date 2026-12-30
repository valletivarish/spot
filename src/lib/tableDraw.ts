import { ageOf } from "./dob";
import { ObjectId, type Db, type Document } from "mongodb";
import { distanceKm, latLngOf, toPoint, type LatLng } from "./geo";
import { isDemoSeed } from "./photos";
import { womenOnlyBlock } from "./womenOnly";
import { notify } from "./notify";
import { findClash } from "./clash";
import { MIN_SEATS, TABLE_MINS, makeTables, pairKey, questionFor, settle, type Guest, type Pref, type Round } from "./table";

// Runs the draw and the reveal. There's no scheduler: the first person in the city to open Spot after the
// time sets it off, and each step is safe to start twice.

export type Signup = { _id: string; round: string; city: string; userId: string; pref: Pref; answer: string; createdAt: Date };
type Venue = { name: string; area: string; location: ReturnType<typeof toPoint> };
export type Table = {
  _id: string; round: string; city: string; memberIds: string[]; womenOnly: boolean; venue: Venue | null;
  planId: ObjectId; createdAt: Date; revealedAt?: Date; cancelledAt?: Date;
  // three evenings (tableAgain.ts): which evening this is, the table it grew from, and how the picks went
  evening?: number; root?: string; parent?: string; endsAt?: Date; askedAt?: Date; againClaim?: Date; againAt?: Date; againPairs?: string[];
};
export const signups = (d: Db) => d.collection<Signup>("tableSignups");
export const tables = (d: Db) => d.collection<Table>("tables");
const rounds = (d: Db) => d.collection<{ _id: string; startedAt: Date; drawnAt?: Date }>("tableRounds");

export const usersOf = async (d: Db, ids: string[]) =>
  new Map((await d.collection("users").find({ _id: { $in: ids.filter((x) => ObjectId.isValid(x)).map((x) => new ObjectId(x)) } }).toArray()).map((u) => [String(u._id), u]));

/** The sign-ups that count. Demo people only ever sit with a developer, never in production. */
export async function comingTo(d: Db, city: string, key: string) {
  const list = await signups(d).find({ round: key, city }).toArray();
  const users = await usersOf(d, list.map((s) => s.userId));
  return { users, list: list.filter((s) => users.has(s.userId) && (process.env.NODE_ENV !== "production" || !isDemoSeed(users.get(s.userId)!.avatarSeed))) };
}

const guest = (s: Signup, u: Document): Guest => ({ id: s.userId, interests: (u.interests as string[]) ?? [], gender: u.gender === "female" && womenOnlyBlock(u) ? undefined : u.gender, pref: s.pref, at: latLngOf(u.location), age: ageOf(u) });
export const apartOf = (users: Map<string, Document>) => new Set([...users.values()].flatMap((u) => ((u.blockedIds as unknown[]) ?? []).map((b) => pairKey(String(u._id), String(b)))));

/** Works out the tables without saving anything. The developer preview uses this too. */
export async function plan(d: Db, city: string, round: Round) {
  const { users, list } = await comingTo(d, city, round.key);
  const ids = list.map((s) => s.userId);
  const met = new Set<string>();
  const pairs = (m: string[]) => m.forEach((a, i) => m.slice(i + 1).forEach((b) => met.add(pairKey(a, b))));
  const [past, friends] = await Promise.all([
    tables(d).find({ city, round: { $ne: round.key }, memberIds: { $in: ids }, revealedAt: { $exists: true } }).sort({ round: -1 }).limit(500).toArray(),
    d.collection("friendships").find({ status: "accepted", members: { $in: ids } }, { projection: { members: 1 } }).toArray(),
  ]);
  past.forEach((t) => pairs(t.memberIds));
  friends.forEach((f) => pairs(f.members as string[]));
  const made = makeTables(list.map((s) => guest(s, users.get(s.userId)!)), { apart: apartOf(users), met }, `${city}:${round.key}`);
  const venues = await venuesIn(d, city);
  return {
    users, list, left: made.left,
    tables: made.tables.map((t) => ({ ...t, venue: takeNearest(venues, t.ids.map((id) => latLngOf(users.get(id)!.location))) })),
  };
}

/** Public, easy, daytime places. No pubs. */
async function venuesIn(d: Db, city: string): Promise<Venue[]> {
  const b = await d.collection("businesses").find({ city, status: "approved", bizType: { $in: ["cafe", "restaurant"] }, location: { $exists: true } }).limit(200).toArray();
  return b.map((x) => ({ name: String(x.name), area: String(x.neighborhood ?? ""), location: x.location as Venue["location"] }));
}
/** The place closest to everyone, and off the list so two tables don't land together (until places run out). */
function takeNearest(venues: Venue[], people: (LatLng | null)[]): Venue | null {
  if (!venues.length) return null;
  const far = (v: Venue) => people.reduce((n, p) => n + (distanceKm(p, latLngOf(v.location)) ?? 0), 0);
  const best = venues.reduce((a, b) => (far(b) < far(a) ? b : a));
  if (venues.length > 1) venues.splice(venues.indexOf(best), 1);
  return best;
}

const dup = (e: unknown) => (e as { code?: number })?.code === 11000;

/** Friday night: seat everyone, once. */
export async function ensureDraw(d: Db, city: string, round: Round, now: Date) {
  if (now < round.closesAt || now >= round.startsAt) return;
  const _id = `${city}:${round.key}`;
  const was = await rounds(d).findOne({ _id });
  if (was?.drawnAt) return;
  if (!was) {
    try {
      await rounds(d).insertOne({ _id, startedAt: now });
    } catch (e) {
      if (dup(e)) return; // someone else just started it
      throw e;
    }
  } else {
    // a draw that died half way is picked up again after a minute, by one person
    if (now.getTime() - was.startedAt.getTime() < 60_000) return;
    if (!(await rounds(d).updateOne({ _id, startedAt: was.startedAt }, { $set: { startedAt: now } })).modifiedCount) return;
  }
  // joined another plan for that time since? Then you're not coming to this one
  for (const s of (await comingTo(d, city, round.key)).list) {
    const clash = await findClash(d, s.userId, round.startsAt, TABLE_MINS);
    if (!clash) continue;
    await signups(d).deleteOne({ _id: s._id });
    await notify(s.userId, "table", `You joined ${clash.title} for the same time, so we gave up your seat at the Saturday Table`, "/meet/table");
  }
  const p = await plan(d, city, round);
  for (const [i, t] of p.tables.entries())
    await tables(d).updateOne(
      { _id: `${_id}:${i}` },
      { $setOnInsert: { round: round.key, city, memberIds: t.ids, womenOnly: t.womenOnly, venue: t.venue, planId: new ObjectId(), createdAt: now } },
      { upsert: true },
    );
  await rounds(d).updateOne({ _id }, { $set: { drawnAt: now } });
  for (const t of p.tables) for (const id of t.ids) await notify(id, "table", `Your Saturday Table is set: ${t.ids.length} of you. See the clues`, "/meet/table");
  for (const id of p.left) await notify(id, "table", "We couldn't seat you well this Saturday. Come back for next week's table", "/meet/table");
}

/** Saturday morning: each table becomes a private plan with a place and a chat. */
export async function ensureReveal(d: Db, city: string, round: Round, now: Date) {
  if (now < round.revealAt || now >= round.endsAt) return;
  for (const t of await tables(d).find({ round: round.key, city, revealedAt: { $exists: false }, cancelledAt: { $exists: false } }).toArray()) {
    const users = await usersOf(d, t.memberIds);
    const says = new Map((await signups(d).find({ _id: { $in: t.memberIds.map((x) => `${t.round}:${x}`) } }).toArray()).map((s) => [s.userId, s]));
    // people may have left or blocked each other since Friday, so the promises are checked again
    const { stay, out } = settle(t.memberIds.filter((x) => users.has(x) && says.has(x)).map((x) => guest(says.get(x)!, users.get(x)!)), apartOf(users));
    const ids = stay.map((g) => g.id);
    const called = ids.length < MIN_SEATS;
    if (!called) {
      await d
        .collection("activities")
        .insertOne({
          _id: t.planId,
          title: "The Saturday Table",
          description: `Say hi, then guess who wrote which answer to: ${questionFor(t.round)} No table is booked, so whoever gets there first grabs one.`,
          category: "cafe", coverSeed: "saturday-table",
          organizerId: null, tableId: t._id,
          venueName: t.venue?.name ?? "", neighborhood: t.venue?.area ?? "", city, location: t.venue?.location ?? null,
          startAt: round.startsAt, durationMins: TABLE_MINS, capacity: ids.length, skillLevel: "all-levels", womenOnly: t.womenOnly,
          access: "private", recurrence: "once", status: "active", createdAt: now, groupId: null,
          rsvps: ids.map((userId) => ({ userId, status: "in", at: now })),
        })
        .catch((e) => {
          if (!dup(e)) throw e; // already made by someone who got here a moment earlier
        });
    }
    const r = await tables(d).updateOne(
      { _id: t._id, revealedAt: { $exists: false }, cancelledAt: { $exists: false } },
      { $set: called ? { cancelledAt: now } : { revealedAt: now, memberIds: ids } },
    );
    if (!r.modifiedCount) continue; // they'll send the messages
    for (const id of ids) await notify(id, "table", called ? "Too many people dropped out of your Saturday Table, so it's off this week. Sorry!" : `Your Saturday Table: see who's coming${t.venue ? ` to ${t.venue.name}` : ""}`, "/meet/table");
    for (const g of out) if (!called) await notify(g.id, "table", "Your table changed and we couldn't keep it how you asked, so you're off it this week. Sorry!", "/meet/table");
  }
}
