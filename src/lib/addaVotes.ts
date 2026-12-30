import { ObjectId, type Db } from "mongodb";
import { dayIST, questionFor, smileFor, type Question } from "./adda";
import { askLine, fillSeats, type Candidate } from "./addaFour";
import { viewerOf } from "./audience";
import { cinemaFor, cleanFilms, type CinemaId } from "./films";
import { FACE_FIELDS, photoOf } from "./photos";
import { notify } from "./notify";
import { reachOf } from "./reach";
import type { User } from "./types";

export type AddaVote = { _id: string; q: string; userId: string; option: number; city: string; createdAt: Date; /** the three people in your four, once every seat is taken */ team?: string[]; /** your four were invited to a plan */ asked?: boolean };
const votes = (d: Db) => d.collection<AddaVote>("addaVotes");
export const voteId = (q: string, userId: string) => `${q}|${userId}`;

/** Below this, a city's split says more about who is awake than about the city, so all of India is shown. */
export const MIN_CITY_VOTES = 5;
const FACES = 8;

export const myCinema = (me: User): CinemaId => cinemaFor({ cinema: me.cinema, languages: me.datingDetails?.languages, city: me.city, state: me.state });
export const todayFor = (me: User, now = Date.now()): Question => questionFor(dayIST(now), myCinema(me));

const tally = async (d: Db, match: object, n: number) => {
  const rows = await votes(d).aggregate<{ _id: number; n: number }>([{ $match: match }, { $group: { _id: "$option", n: { $sum: 1 } } }]).toArray();
  return Array.from({ length: n }, (_, i) => rows.find((r) => r._id === i)?.n ?? 0);
};
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);

/**
 * Today's question, and once you've answered, how it split and who is on which side near you.
 * Before that you only see how many answered: a question you've seen the answers to isn't a question.
 * People who are private show up only to friends and followers; blocked either way never do.
 */
export async function addaFor(d: Db, me: User) {
  const day = dayIST();
  const cinema = myCinema(me);
  const q = questionFor(day, cinema);
  const myId = String(me._id);
  const cities = await reachOf(d, me);
  const [mine, city] = await Promise.all([votes(d).findOne({ _id: voteId(q.id, myId) }), tally(d, { q: q.id, city: { $in: cities } }, q.options.length)]);
  const base = { question: { ...q, day }, smile: smileFor(day, cinema), cinema, films: cleanFilms(me.films), answered: sum(city), myVote: mine?.option ?? null, city: me.city ?? "" };
  if (!mine) return { ...base, result: null };

  const local = sum(city) >= MIN_CITY_VOTES;
  const counts = local ? city : await tally(d, { q: q.id }, q.options.length);
  const v = await viewerOf(d, me);
  const known = (id: string) => v.ties.friends.has(id) || v.ties.following.has(id);
  const shut = [...v.privateIds.filter((x) => !known(x)), ...v.ties.hidden, myId];
  const side = async (option: number | { $ne: number }) => {
    const rows = await votes(d).find({ q: q.id, city: { $in: cities }, option, userId: { $nin: shut } }).sort({ createdAt: -1 }).limit(60).toArray();
    // people you don't know yet come first: that's who this is for
    return rows.sort((a, b) => Number(known(a.userId)) - Number(known(b.userId))).slice(0, FACES);
  };
  const [same, other] = await Promise.all([side(mine.option), side({ $ne: mine.option })]);
  const seats = await fourFor(d, mine, q.options.length, cities, new Set(shut), known);
  const ids = [...same, ...other, ...seats].map((r) => new ObjectId(r.userId));
  const people = new Map((await d.collection("users").find({ _id: { $in: ids } }, { projection: { ...FACE_FIELDS } }).toArray()).map((u) => [String(u._id), u]));
  const show = (rows: { userId: string; option: number }[]) =>
    rows.filter((r) => people.get(r.userId)?.name).map((r) => ({ id: r.userId, name: String(people.get(r.userId)!.name).split(" ")[0], photo: photoOf(people.get(r.userId)), said: q.options[r.option] }));
  return { ...base, result: { counts, total: sum(counts), local, same: show(same), other: show(other), asked: !!mine.asked, four: q.options.map((said, option) => (option === mine.option ? null : (show(seats.filter((x) => x.option === option))[0] ?? { said }))).filter((x) => x !== null) } };
}

/**
 * The people in my four, besides me. If someone already has me in theirs, that's my four too, so it's the same team from
 * every side. Once it's full it's saved and stays; a seat opens again only if someone leaves or one of you blocks the other.
 */
async function fourFor(d: Db, mine: AddaVote, options: number, cities: string[], shut: ReadonlySet<string>, known: (id: string) => boolean): Promise<Candidate[]> {
  const rows = await votes(d).find({ q: mine.q, city: { $in: cities } }, { projection: { userId: 1, option: 1, team: 1 } }).sort({ createdAt: 1, _id: 1 }).limit(2000).toArray();
  const taken = new Set(rows.flatMap((r) => (r.team ? [r.userId, ...r.team] : [])));
  const candidates = rows.filter((r) => !shut.has(r.userId)).map((r) => ({ userId: r.userId, option: r.option, taken: taken.has(r.userId), known: known(r.userId) }));
  const theirs = mine.team ? undefined : rows.find((r) => r.team?.includes(mine.userId) && !shut.has(r.userId));
  const kept = mine.team ?? (theirs ? [theirs.userId, ...theirs.team!] : []);
  const seats = fillSeats(mine.option, options, candidates, kept);
  const team = seats.map((s) => s.userId);
  if (seats.length === options - 1 && team.join() !== mine.team?.join()) await votes(d).updateOne({ _id: mine._id }, { $set: { team } });
  return seats;
}

const ASKS_A_DAY = 2;
/** Asks my four to a plan I just made. The server picks who, from my own saved four, and each question can do this once. */
export async function askFour(d: Db, me: User, plan: { id: string; title: string; womenOnly: boolean }): Promise<number> {
  const adda = await addaFor(d, me); // seats are checked again now, so nobody who left or blocked me is asked
  const four = (adda.result?.four ?? []).filter((p): p is { id: string; name: string; photo: string; said: string } => "id" in p);
  if (!four.length) return 0;
  const once = await votes(d).updateOne({ _id: voteId(adda.question.id, String(me._id)), asked: { $ne: true } }, { $set: { asked: true } });
  if (!once.modifiedCount) return 0;
  let n = 0;
  for (const p of four) {
    const _id = new ObjectId(p.id);
    if (plan.womenOnly && !(await d.collection("users").findOne({ _id, gender: "female" }, { projection: { _id: 1 } }))) continue;
    if ((await d.collection("notifications").countDocuments({ userId: _id, kind: "adda", createdAt: { $gte: new Date(Date.now() - 864e5) } })) >= ASKS_A_DAY) continue;
    await notify(p.id, "adda", askLine(String(me.name ?? "Someone").split(" ")[0], p.said, plan.title), `/meet/plans/${plan.id}`, String(me._id));
    n++;
  }
  return n;
}

/** Saves an answer. One per person per question, and the first one stands. */
export async function castVote(d: Db, me: User, option: number): Promise<void> {
  const q = todayFor(me);
  const userId = String(me._id);
  await votes(d)
    .updateOne({ _id: voteId(q.id, userId) }, { $setOnInsert: { q: q.id, userId, option, city: me.city ?? "", createdAt: new Date() } }, { upsert: true })
    .catch((e) => (e?.code === 11000 ? null : Promise.reject(e))); // two taps at once: one of them won
}

const ROOMS = [
  { slot: "film", title: "Film talk", topic: "New releases, old favourites" },
  { slot: "sport", title: "Match talk", topic: "Live while the match is on" },
] as const;

/** Every city has these two rooms, made the first time someone there opens Adda. */
export async function roomsFor(d: Db, city: string) {
  if (!city) return [];
  const col = d.collection("vibes");
  const find = () => col.find({ city, slot: { $in: ROOMS.map((r) => r.slot) } }, { projection: { slot: 1, title: 1, topic: 1 } }).toArray();
  let have = await find();
  if (have.length < ROOMS.length) {
    for (const r of ROOMS)
      await col
        .updateOne({ city, slot: r.slot }, { $setOnInsert: { title: r.title, topic: r.topic, neighborhood: city, active: true, participants: [], createdAt: new Date() } }, { upsert: true })
        .catch((e) => (e?.code === 11000 ? null : Promise.reject(e)));
    have = await find();
  }
  return have.map((r) => ({ id: String(r._id), slot: String(r.slot), title: String(r.title), topic: String(r.topic) }));
}
