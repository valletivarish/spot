import { MIN_SEATS, pairKey, settle, type Guest } from "./table";

// Three evenings. Strangers become friends by meeting again, not by matching. After a table, everyone privately picks who
// they'd see again. Only picks that go both ways count, and nobody ever learns about one that didn't. When three or more
// all picked each other and share a free evening, Spot plans it. Then it asks again after that one.

const HOUR = 3600e3;
const DAY = 24 * HOUR;
const IST = 5.5 * HOUR;
const istDay = (t: number) => Math.floor((t + IST) / DAY) * DAY - IST; // midnight in India, as a moment

/** Picks close at 8 pm, three days after the evening (Tuesday, for a Saturday table). */
export const closesAt = (end: Date) => new Date(istDay(+end) + 3 * DAY + 20 * HOUR);

/** The next Thursday evening, Sunday morning and Sunday evening, with most of a day's notice. Never Saturday: that's for new tables. */
export function slotsAfter(close: Date): Date[] {
  const out: number[] = [];
  for (let i = 0; out.length < 3; i++) {
    const day = istDay(+close) + i * DAY;
    const dow = new Date(day + IST).getUTCDay();
    for (const h of dow === 4 ? [19] : dow === 0 ? [11, 17] : []) if (day + h * HOUR >= +close + 15 * HOUR) out.push(day + h * HOUR);
  }
  return out.slice(0, 3).map((t) => new Date(t));
}

export type Vote = { id: string; picks: string[]; times: string[]; gender?: string; /** a woman who only comes if another woman does */ company: boolean };

/** Pairs who picked each other, never including people kept apart by a block. */
export function mutualPairs(votes: Vote[], apart: ReadonlySet<string>): string[] {
  const out: string[] = [];
  for (const [i, a] of votes.entries()) for (const b of votes.slice(i + 1)) if (a.picks.includes(b.id) && b.picks.includes(a.id) && !apart.has(pairKey(a.id, b.id))) out.push(pairKey(a.id, b.id));
  return out;
}

/** The biggest group of three or more who all picked each other and can all make one time; then the same for whoever is left. */
export function nextGroups(votes: Vote[], times: string[], apart: ReadonlySet<string>): { ids: string[]; time: string }[] {
  const both = new Set(mutualPairs(votes, apart));
  const asGuest = (v: Vote): Guest => ({ id: v.id, interests: [], gender: v.gender, pref: v.company ? "company" : "any", at: null });
  let left = votes;
  const out: { ids: string[]; time: string }[] = [];
  for (;;) {
    let best: { ids: string[]; time: string } | null = null;
    for (const time of times) {
      const can = left.filter((v) => v.times.includes(time));
      // a table has at most 6 people, so trying every group is at most 64
      for (let m = 1; m < 1 << can.length; m++) {
        const g = can.filter((_, i) => m & (1 << i));
        if (g.length < MIN_SEATS || g.length <= (best?.ids.length ?? 0)) continue;
        if (g.some((a, i) => g.slice(i + 1).some((b) => !both.has(pairKey(a.id, b.id)))) || settle(g.map(asGuest), apart).out.length) continue;
        best = { ids: g.map((v) => v.id), time };
      }
    }
    if (!best) return out;
    out.push(best);
    left = left.filter((v) => !best.ids.includes(v.id));
  }
}

export const eveningTitle = (n: number) => (n === 2 ? "Second evening, same table" : n === 3 ? "Third evening, same table" : "Your regulars");
/** What people at a table are to each other by now. */
export const STAGES = ["Strangers", "Familiar faces", "Regulars"] as const;
