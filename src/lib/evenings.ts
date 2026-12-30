import { neighborhoodByName, areasOf, distanceKm, placeName, type LatLng } from "./geo";
import { hashString } from "./utils";

// Dating on Spot asks "would you go on this evening with them?", not "do you like this face?".
// Each person in your deck comes with three evenings that suit you both. Saying yes to one is the like, so a match
// already has a plan. Always somewhere public, never late, never built around drinking. Client-safe.

type Slot = "sat-day" | "sat-eve" | "sun-day" | "sun-eve" | "week-eve" | "fri-eve" | "sun-morning";
type Idea = { id: string; title: string; line: string; likes: string[]; /** kinds of business that suit it */ at: string[]; slot: Slot };

const IDEAS: readonly Idea[] = [
  { id: "chai", title: "One chai, maybe three", line: "Stay for one. Order another only if you're both still talking.", likes: ["cafe", "networking"], at: ["cafe", "juice_tea"], slot: "week-eve" },
  { id: "phones", title: "Coffee, phones face down", line: "First one to check theirs pays the bill.", likes: ["cafe", "study", "networking"], at: ["cafe"], slot: "sat-day" },
  { id: "film", title: "A film, then an argument about it", line: "One picks the film. The other gets the popcorn.", likes: ["movie"], at: [], slot: "sun-day" },
  { id: "stalls", title: "Three food stalls, one winner", line: "Share a plate at each. Agree on the best, or don't.", likes: ["weekend-plan", "trip"], at: [], slot: "sat-eve" },
  { id: "books", title: "Pick a book for each other", line: "Ten minutes in a bookshop, then explain yourself.", likes: ["book-club", "study"], at: [], slot: "sun-day" },
  { id: "boardgame", title: "Board games, loser buys dessert", line: "Best of three. No reading the rules out loud.", likes: ["board-games", "gaming", "esports"], at: [], slot: "fri-eve" },
  { id: "rally", title: "First to eleven, then breakfast", line: "Any racket will do. Being bad at it helps.", likes: ["badminton", "pickleball", "tennis", "gym", "swimming"], at: [], slot: "sun-morning" },
  { id: "over", title: "Six balls each, then chai", line: "One over to bat, one to bowl. Third umpire not available.", likes: ["box-cricket", "football", "basketball"], at: [], slot: "sat-eve" },
  { id: "run", title: "A slow run and a big breakfast", line: "The run is short. The breakfast isn't.", likes: ["running", "cycling", "yoga", "gym", "hiking"], at: [], slot: "sun-morning" },
  { id: "photos", title: "Ten photos, one street", line: "Same street, two phones. Swap at the end and see what the other one saw.", likes: ["photography-walk", "hiking", "cycling"], at: [], slot: "sun-morning" },
  { id: "music", title: "Live music, near the back", line: "Close enough to hear it, far enough to talk.", likes: ["music-jam"], at: [], slot: "fri-eve" },
  { id: "tourist", title: "Tourists in your own city", line: "One place you've both lived near and never been to.", likes: ["trip", "photography-walk", "hiking"], at: [], slot: "sat-day" },
  { id: "breakfast", title: "Breakfast before the crowd", line: "Early, hot and quick. If it goes well, it won't be quick.", likes: ["running", "cafe", "yoga"], at: ["restaurant", "qsr"], slot: "sun-morning" },
  { id: "dessert", title: "Dessert first", line: "Start with the sweet. Dinner only if you both want it.", likes: ["weekend-plan", "movie"], at: ["dessert", "bakery", "icecream"], slot: "sun-eve" },
];
export const isEvening = (x: unknown): x is string => IDEAS.some((i) => i.id === x);
/** Every kind of business an evening can point to. */
export const EVENING_VENUES = [...new Set(IDEAS.flatMap((i) => i.at))];

export type EveningVenue = { businessId: string; name: string; area: string; kind: string; at: LatLng | null };
export type Evening = {
  id: string;
  title: string;
  line: string;
  /** null when you live in different cities: there's no evening to name yet */
  at: string | null;
  /** a place on Spot that would suit it, a suggestion and not a booking */
  venue: { businessId: string; name: string } | null;
  /** an area between the two of you */
  area: string;
};
type Side = { id: string; interests?: string[]; neighborhood?: string; city?: string };

const HOUR = 3600e3;
const DAY = 24 * HOUR;
const IST = 5.5 * HOUR;
// [weekdays, hour, minute], all of them times the date planner offers
const SLOTS: Record<Slot, [number[], number, number]> = {
  "sat-day": [[6], 11, 0],
  "sat-eve": [[6], 18, 30],
  "sun-day": [[0], 16, 30],
  "sun-eve": [[0], 18, 30],
  "week-eve": [[3, 4], 18, 30],
  "fri-eve": [[5], 18, 30],
  "sun-morning": [[0], 8, 30],
};

/** The next time a slot comes round, with most of a day's notice. */
export function nextAt(slot: Slot, now: number): Date {
  const [dows, h, m] = SLOTS[slot];
  const today = Math.floor((now + IST) / DAY);
  for (let i = 0; ; i++) {
    const t = (today + i) * DAY - IST + h * HOUR + m * 60e3;
    if (t >= now + 18 * HOUR && dows.includes((((today + i + 4) % 7) + 7) % 7)) return new Date(t);
  }
}

const centre = (name?: string, city?: string): LatLng | null => {
  const n = neighborhoodByName(name);
  return n && (!city || n.city === city) ? { lng: n.center[0], lat: n.center[1] } : null;
};
/** Somewhere between two areas, worked out from their names and never from where either person actually is. */
export function between(a: Side, b: Side): { area: string; at: LatLng | null } {
  const [p, q] = [centre(a.neighborhood, a.city), centre(b.neighborhood, b.city)];
  if (!p || !q) {
    const known = p ? a : q ? b : a;
    return { area: placeName(known.neighborhood), at: p ?? q };
  }
  const mid = { lat: (p.lat + q.lat) / 2, lng: (p.lng + q.lng) / 2 };
  const best = areasOf(a.city).map((n) => ({ n, km: distanceKm(mid, { lng: n.center[0], lat: n.center[1] })! })).sort((x, y) => x.km - y.km)[0];
  return { area: best?.n.name ?? placeName(a.neighborhood), at: mid };
}

const VENUE_KM = 8;
function build(idea: Idea, a: Side, b: Side, venues: readonly EveningVenue[], now: number): Evening {
  const base = { id: idea.id, title: idea.title, line: idea.line };
  if (a.city && b.city && a.city !== b.city) return { ...base, at: null, venue: null, area: "" };
  const mid = between(a, b);
  const near = venues
    .filter((v) => idea.at.includes(v.kind))
    .map((v) => ({ v, km: distanceKm(mid.at, v.at) ?? Infinity }))
    .filter((x) => x.km <= VENUE_KM)
    .sort((x, y) => x.km - y.km)[0]?.v;
  return { ...base, at: nextAt(idea.slot, now).toISOString(), venue: near ? { businessId: near.businessId, name: near.name } : null, area: near?.area || mid.area };
}

/** One evening by its id, for a like or a match that was made on it. */
export function eveningById(id: unknown, a: Side, b: Side, venues: readonly EveningVenue[], now = Date.now()): Evening | null {
  const idea = IDEAS.find((i) => i.id === id);
  return idea ? build(idea, a, b, venues, now) : null;
}

/**
 * Three evenings for two people: things you both like first, then things one of you does, then ones that suit anybody.
 * Three different days where possible. The same pair always gets the same three, whichever side is looking.
 */
export function eveningsFor(a: Side, b: Side, venues: readonly EveningVenue[], now = Date.now(), first?: string | null): Evening[] {
  const pair = [a.id, b.id].sort().join();
  const likes = (s: Side, i: Idea) => i.likes.some((x) => s.interests?.includes(x));
  const score = (i: Idea) => (likes(a, i) && likes(b, i) ? 200 : likes(a, i) || likes(b, i) ? 100 : 0) + (hashString(pair + i.id) % 90);
  const sorted = IDEAS.map((i) => ({ i, s: score(i) + (i.id === first ? 1000 : 0) })).sort((x, y) => y.s - x.s).map((x) => x.i);
  const out: Idea[] = [];
  for (const i of sorted) if (out.length < 3 && !out.some((o) => o.slot === i.slot)) out.push(i);
  return out.map((i) => build(i, a, b, venues, now));
}
