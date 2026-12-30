import { hashString } from "./utils";

// Three quick questions for a new match. You each answer without seeing the other's, and both open at the same moment.
// It gives two people something real to say, and there's no first message to get wrong. Client-safe, written for Spot.

export type Pick2 = { q: string; options: [string, string] };
const POOL: readonly Pick2[] = [
  { q: "First date runs long. You're", options: ["Ordering dessert", "Suggesting a walk"] },
  { q: "Good news arrives. You call", options: ["Mum, before anyone", "The friend who screams"] },
  { q: "Sunday, no plans", options: ["Perfect, leave it that way", "Quick, find me a plan"] },
  { q: "We're lost in a new city", options: ["Ask someone at a tea stall", "Trust the map"] },
  { q: "You're upset. You'd like", options: ["Someone to listen", "Someone to fix it"] },
  { q: "The better compliment", options: ["You make me laugh", "I feel calm around you"] },
  { q: "Texting back", options: ["Straight away, always", "When I can do it properly"] },
  { q: "At a wedding you're found", options: ["On the dance floor", "Near the starters"] },
  { q: "Meeting the friends", options: ["As soon as possible", "Once we're sure"] },
  { q: "A small argument", options: ["Sort it out tonight", "Sleep, then talk"] },
  { q: "Best kind of quiet", options: ["A long drive", "Two people, two books"] },
  { q: "Your side of the thali", options: ["Everything mixed together", "Nothing may touch"] },
  { q: "A surprise is", options: ["The best thing you can do", "Please, give me notice"] },
  { q: "Trip packing happens", options: ["Three days before", "While the cab waits"] },
  { q: "What stays with you longer", options: ["What someone said", "What someone did"] },
];

/** The same three for both people in a chat. */
export function threeFor(convoId: string): Pick2[] {
  return POOL.map((p, i) => ({ p, h: hashString(`${convoId}:${i}`) })).sort((a, b) => a.h - b.h).slice(0, 3).map((x) => x.p);
}

/** Exactly three answers, each 0 or 1, or null. */
export const cleanThree = (x: unknown): number[] | null => (Array.isArray(x) && x.length === 3 && x.every((n) => n === 0 || n === 1) ? (x as number[]) : null);

export type Three = { questions: Pick2[]; mine: number[] | null; /** only once you've both answered */ theirs: number[] | null; theyAnswered: boolean };

/** What one person may see. The other's answers stay on the server until yours are in. */
export function threeView(convoId: string, saved: unknown, myId: string, otherId: string): Three {
  const all = (saved ?? {}) as Record<string, unknown>;
  const mine = cleanThree(all[myId]);
  const theirs = cleanThree(all[otherId]);
  return { questions: threeFor(convoId), mine, theirs: mine ? theirs : null, theyAnswered: !!theirs };
}
