// Who comes first in the Dating deck, and the five picked for you each day.
// Distance alone put the nearest stranger first; this puts the people you'd actually get on with first,
// while staying close by. Real ties (a plan you both went to, a friend in common) count most.

export type FitSignals = {
  samePlans: number; // plans you both went to lately
  mutualFriends: number;
  sharedInterests: number;
  sharedFilms: number; // films you'd both watch again
  addaBoth: number; // daily questions you both answered
  addaSame: number; // and how many of those you answered the same
  likesMe: boolean; // they said yes to you already
  attention: number; // yeses they got from anyone this week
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
  n += Math.min(s.sharedFilms, 2) * 8;
  // agreeing by chance isn't a sign of anything: it counts from three shared questions, above one in four
  if (s.addaBoth >= 3) n += Math.round(Math.max(0, s.addaSame / s.addaBoth - 0.25) * 24);
  if (s.sameIntent) n += 20;
  if (s.likesMe) n += 25;
  // a fair turn for everyone: the fewer yeses someone got this week, the further up they come
  n += Math.max(0, 12 - s.attention * 2);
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

export const DAILY = 5;
export type Today = { day: number; ids: string[] };

/**
 * Today's five. They're picked once and kept, so a refresh never swaps them or hands out more.
 * `done` is everyone already answered. `refill` (new filters) keeps those and picks again for the rest.
 */
export function pickToday(saved: Today | null | undefined, day: number, deck: string[], done: ReadonlySet<string>, refill = false): Today {
  let ids = saved?.day === day ? saved.ids : [];
  if (refill) ids = ids.filter((id) => done.has(id));
  for (const id of deck) {
    if (ids.length >= DAILY) break;
    if (!ids.includes(id) && !done.has(id)) ids = [...ids, id];
  }
  return { day, ids };
}
