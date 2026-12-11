import type { Db } from "mongodb";
import type { DatingPrompt } from "./types";

// Prompts people can answer on their Dating card. Kept short and local on purpose.
export const DATING_PROMPTS = [
  "The fastest way to my heart is",
  "Best chai in the city is at",
  "A perfect Sunday looks like",
  "I'll know it's going well if",
  "Ask me about",
  "My most controversial food opinion",
  "We'll get along if you",
  "Green flag I look for",
] as const;

export const MAX_PROMPTS = 3;
export const YOUR_TURN_LIMIT = 5;
export const CLOSE_MESSAGE = "Thanks for the chat. I don't think we're a match, wishing you the best.";

type ConvoLite = { lastFrom?: string | null; closed?: boolean };

// A conversation is "your turn" when the other person spoke last and it is still open.
export function countYourTurn(convos: ConvoLite[], myId: string): number {
  return convos.filter((c) => !c.closed && !!c.lastFrom && c.lastFrom !== myId).length;
}

export async function yourTurnFor(d: Db, myId: string): Promise<number> {
  const convos = await d
    .collection("convos")
    .find({ members: myId, kind: "dating", closed: { $ne: true } }, { projection: { lastFrom: 1, closed: 1 } })
    .toArray();
  return countYourTurn(convos as ConvoLite[], myId);
}

// Validate user input: known prompts only, no repeats, short answers, at most three.
export function cleanPrompts(input: unknown): DatingPrompt[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: DatingPrompt[] = [];
  for (const p of input) {
    const q = String(p?.q ?? "");
    const a = String(p?.a ?? "").trim().slice(0, 120);
    if (!a || seen.has(q) || !(DATING_PROMPTS as readonly string[]).includes(q)) continue;
    seen.add(q);
    out.push({ q, a });
    if (out.length === MAX_PROMPTS) break;
  }
  return out;
}
