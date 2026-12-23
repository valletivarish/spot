// The Saturday Table. Once a week you say yes and answer one question. On Friday night Spot seats you with a
// few people you'd get on with, but shows only clues. On Saturday morning you find out who, and where.
// One shared evening a week works with a small crowd: everyone who's curious turns up at the same time.

import { distanceKm, type LatLng } from "./geo";

export const TABLE_CITIES = ["Hyderabad"]; // open a city here once it has enough people
export const MIN_SEATS = 3;
export const MAX_SEATS = 6;
export const ANSWER_MAX = 90;
export const TABLE_MINS = 120;

const HOUR = 3600e3;
const IST = 5.5 * HOUR; // India has one clock and no summer time

export type Phase = "open" | "drawn" | "revealed";
export type Round = { key: string; closesAt: Date; revealAt: Date; startsAt: Date; endsAt: Date };

/** This week's table: Saturday 5 to 7 pm. Sign-ups close Friday 8 pm; names and place come Saturday 10 am. */
export function roundAt(now: Date): Round {
  const ist = new Date(now.getTime() + IST); // read with getUTC* it says Indian time
  const day = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
  let start = day + ((6 - ist.getUTCDay() + 7) % 7) * 24 * HOUR + 17 * HOUR - IST;
  if (now.getTime() >= start + TABLE_MINS * 6e4) start += 7 * 24 * HOUR;
  return {
    key: new Date(start + IST).toISOString().slice(0, 10),
    closesAt: new Date(start - 21 * HOUR),
    revealAt: new Date(start - 7 * HOUR),
    startsAt: new Date(start),
    endsAt: new Date(start + TABLE_MINS * 6e4),
  };
}
export const phaseAt = (r: Round, now: Date): Phase => (now < r.closesAt ? "open" : now < r.revealAt ? "drawn" : "revealed");

export const QUESTIONS = [
  "What's your most controversial biryani opinion?",
  "What can you talk about for an hour without stopping?",
  "What's something people always get wrong about you?",
  "What's a small thing that makes your whole day better?",
  "What did you want to be when you were ten?",
  "Which place in this city do you never get tired of?",
] as const;
/** Everyone answers the same question, and it changes each week. */
export const questionFor = (key: string) => QUESTIONS[Math.floor(Date.parse(key) / (7 * 24 * HOUR)) % QUESTIONS.length];

/** The answer is shown to strangers without a name, so nothing that gives the person away. */
export function cleanAnswer(input: unknown): { answer: string; problem: string | null } {
  const answer = typeof input === "string" ? input.replace(/\s+/g, " ").trim().slice(0, ANSWER_MAX) : "";
  const problem =
    answer.length < 3 ? "Answer the question. It's how your table gets curious about you"
    : /https?:|www\.|\w\.(com|in|me|io)\b|@\w/i.test(answer) || answer.replace(/[\s-]/g, "").match(/\d{7,}/) ? "Leave out links, handles and numbers. It's a secret who you are"
    : null;
  return { answer, problem };
}

export type Pref = "women" | "company" | "any"; // women only / at least one other woman / anyone
export const isPref = (x: unknown): x is Pref => x === "women" || x === "company" || x === "any";
export type Guest = { id: string; interests: string[]; gender?: string; pref: Pref; at: LatLng | null; age?: number | null };

export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
type Pairs = { apart: ReadonlySet<string>; met: ReadonlySet<string> };

function pairScore(a: Guest, b: Guest, { apart, met }: Pairs) {
  const k = pairKey(a.id, b.id);
  if (apart.has(k)) return -1000; // blocked: never
  const shared = a.interests.filter((x) => b.interests.includes(x)).length;
  const km = distanceKm(a.at, b.at) ?? 8;
  const years = a.age && b.age ? Math.abs(a.age - b.age) : 0;
  // new faces are the point, so people who know each other are kept apart when there's a choice
  return Math.min(shared, 3) * 4 - Math.min(km, 25) * 0.4 - Math.max(0, years - 6) * 0.6 - (met.has(k) ? 12 : 0);
}

/** A woman who asked for company, and is the only woman here. */
const alone = (t: Guest[]) => t.find((g) => g.gender === "female" && g.pref === "company" && t.filter((x) => x.gender === "female").length < 2);

function tableScore(t: Guest[], p: Pairs) {
  let n = alone(t) ? -1000 : 0;
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) n += pairScore(t[i], t[j], p);
  return n;
}
const fine = (t: Guest[], p: Pairs) => !alone(t) && !t.some((a, i) => t.some((b, j) => j > i && p.apart.has(pairKey(a.id, b.id))));

/** Takes out, one by one, whoever would break a promise at this table. Used at the draw, and again before the reveal. */
export function settle(t: Guest[], apart: ReadonlySet<string>): { stay: Guest[]; out: Guest[] } {
  const p = { apart, met: new Set<string>() };
  const stay = [...t];
  const out: Guest[] = [];
  while (!fine(stay, p)) {
    const g = alone(stay) ?? stay.find((a) => stay.some((b) => b !== a && apart.has(pairKey(a.id, b.id))))!;
    out.push(...stay.splice(stay.indexOf(g), 1));
  }
  return { stay, out };
}

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seats one pool: split evenly, then keep swapping people while it makes tables better. */
function seat(pool: Guest[], p: Pairs, rand: () => number): { tables: Guest[][]; left: Guest[] } {
  if (pool.length < MIN_SEATS) return { tables: [], left: pool };
  const k = Math.ceil(pool.length / MAX_SEATS);
  const order = [...pool].sort((a, b) => (a.id < b.id ? -1 : 1));
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const tables: Guest[][] = Array.from({ length: k }, () => []);
  order.forEach((g, i) => tables[i % k].push(g));
  const scores = tables.map((t) => tableScore(t, p));
  for (let n = 0; k > 1 && n < Math.min(20000, pool.length * 200); n++) {
    const a = Math.floor(rand() * k);
    const b = (a + 1 + Math.floor(rand() * (k - 1))) % k;
    const i = Math.floor(rand() * tables[a].length);
    const j = Math.floor(rand() * tables[b].length);
    const swap = () => ([tables[a][i], tables[b][j]] = [tables[b][j], tables[a][i]]);
    swap();
    const [sa, sb] = [tableScore(tables[a], p), tableScore(tables[b], p)];
    if (sa + sb > scores[a] + scores[b]) [scores[a], scores[b]] = [sa, sb];
    else swap();
  }
  // the promises come before a full table: whoever still breaks one gets up, and a table under three folds
  const left: Guest[] = [];
  const kept: Guest[][] = [];
  for (const t of tables) {
    const { stay, out } = settle(t, p.apart);
    left.push(...out);
    if (stay.length >= MIN_SEATS) kept.push(stay);
    else left.push(...stay);
  }
  const still = left.filter((g) => {
    const t = kept.find((x) => x.length < MAX_SEATS && fine([...x, g], p));
    if (t) t.push(g);
    return !t;
  });
  return { tables: kept, left: still };
}

/** Everyone who said yes → tables of 3 to 6, plus anyone we couldn't seat without breaking a promise. Same input, same tables. */
export function makeTables(guests: Guest[], p: Pairs, seed: string): { tables: { ids: string[]; womenOnly: boolean }[]; left: string[] } {
  const rand = rng(seed);
  const wantsWomen = (g: Guest) => g.gender === "female" && g.pref === "women";
  const w = seat(guests.filter(wantsWomen), p, rand);
  const m = seat(guests.filter((g) => !wantsWomen(g)), p, rand);
  const ids = (t: Guest[]) => t.map((g) => g.id);
  return {
    tables: [...w.tables.map((t) => ({ ids: ids(t), womenOnly: true })), ...m.tables.map((t) => ({ ids: ids(t), womenOnly: false }))],
    left: ids([...w.left, ...m.left]),
  };
}

/** A hint about someone at your table: enough to wonder, not enough to look them up. */
export function clueFor(them: { interests: string[]; newHere: boolean; area?: string }, mine: string[], label: (id: string) => string, city: string): string {
  const shared = them.interests.find((i) => mine.includes(i));
  const first = shared ? `Also into ${label(shared)}` : them.interests[0] ? `Into ${label(them.interests[0])}` : "Full of surprises";
  const then = them.newHere ? `new in ${city}` : them.area ? `lives around ${them.area}` : "";
  return then ? `${first}, ${then}` : first;
}
