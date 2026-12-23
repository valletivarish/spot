// Who comes first in the Dating deck, and an easy first date for a new match.
// Distance alone put the nearest stranger first; this puts the people you'd actually get on with first,
// while staying close by. Real ties (a plan you both went to, a friend in common) count most.

export type FitSignals = {
  samePlans: number; // plans you both went to lately
  mutualFriends: number;
  sharedInterests: number;
  sameIntent: boolean; // both want the same kind of thing
  km: number | null;
  away: boolean; // lives in another city
  verified: boolean;
  hasPrompts: boolean; // took the time to fill their card
  isNew: boolean;
};

export function fitScore(s: FitSignals): number {
  let n = 0;
  n += Math.min(s.samePlans, 2) * 30;
  n += Math.min(s.mutualFriends, 3) * 15;
  n += Math.min(s.sharedInterests, 3) * 12;
  if (s.sameIntent) n += 20;
  if (s.verified) n += 8;
  if (s.hasPrompts) n += 6;
  if (s.isNew) n += 5; // a fair first look for people who just joined
  // closeness still matters: up to 25 points, fading out by 15 km
  if (s.km != null) n += Math.max(0, 25 - (s.km * 25) / 15);
  if (s.away) n -= 60; // other cities come after your own
  return Math.round(n);
}

/** Shuffle by score, with a small daily jitter so the same order doesn't repeat every visit. */
export function rankDeck<T extends { id: string }>(cards: T[], score: (c: T) => number, seed: number): T[] {
  const jitter = (id: string) => {
    let h = seed | 0;
    for (const ch of id) h = (Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0) | 0;
    return ((h >>> 0) % 1000) / 100; // 0..10
  };
  return cards
    .map((c) => ({ c, s: score(c) + jitter(c.id) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.c);
}

// One short, low-pressure first date per interest: public, daytime-friendly, easy to leave.
const IDEAS: Record<string, string> = {
  "box-cricket": "Join an open box-cricket game, then chai",
  football: "Catch a 5-a-side, then a juice after",
  badminton: "A doubles game with friends, then dosa",
  pickleball: "Try pickleball together, no skill needed",
  tennis: "A relaxed rally, then breakfast",
  basketball: "Shoot hoops for half an hour, then coffee",
  running: "A slow morning run, then breakfast",
  cycling: "An early ride, then filter coffee",
  gym: "Coffee after your workouts",
  yoga: "A morning yoga class, then fresh juice",
  swimming: "A swim, then a long lunch",
  gaming: "A gaming cafe and a few rounds",
  "board-games": "A board-game cafe, one quick game",
  esports: "Watch a match at a gaming cafe",
  study: "A quiet cafe, a book each, a chat after",
  "book-club": "A bookshop browse, then coffee",
  cafe: "Coffee at a cafe you both haven't tried",
  networking: "Coffee and a walk",
  "music-jam": "A live music night",
  hiking: "A short morning trail with a group",
  "photography-walk": "A photo walk through the old city",
  "weekend-plan": "A weekend market stroll",
  trip: "A day trip with a group",
  movie: "An afternoon movie, then snacks",
};
export const FALLBACK_IDEA = "Coffee somewhere busy, for an hour";

/** The first shared interest that has an idea, else a plain coffee. */
export function firstDateIdea(mine: string[], theirs: string[]): { idea: string; because: string | null } {
  const shared = mine.filter((i) => theirs.includes(i) && IDEAS[i]);
  return shared.length ? { idea: IDEAS[shared[0]], because: shared[0] } : { idea: FALLBACK_IDEA, because: null };
}
