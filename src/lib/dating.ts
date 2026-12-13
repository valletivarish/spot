import type { Db } from "mongodb";
import type { DatingPrompt } from "./types";
import { hashString } from "./utils";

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

export async function yourTurnFor(d: Db, myId: string, hidden?: Set<string>): Promise<number> {
  const convos = await d
    .collection("convos")
    .find({ members: myId, kind: "dating", closed: { $ne: true } }, { projection: { lastFrom: 1, closed: 1, members: 1 } })
    .toArray();
  const open = hidden?.size ? convos.filter((c) => !(c.members as string[]).some((m) => m !== myId && hidden.has(m))) : convos;
  return countYourTurn(open as ConvoLite[], myId);
}

/** Everyone I blocked plus everyone who blocked me: neither side sees the other anywhere in Dating. */
export async function hiddenFor(d: Db, me: { _id?: unknown; blockedIds?: unknown[] }): Promise<Set<string>> {
  const myId = String(me._id);
  const blockedMe = await d.collection("users").find({ blockedIds: myId }, { projection: { _id: 1 } }).toArray();
  return new Set([...(me.blockedIds ?? []).map(String), ...blockedMe.map((u) => String(u._id))]);
}

// Seeded demo accounts have phones like 9000000001 / 9101000017 and no age on file.
const SEED_PHONE = /^9\d0[01]000\d{3}$/;
export const isSeedUser = (u: { phone?: unknown; age?: unknown }) => u.age == null && SEED_PHONE.test(String(u.phone ?? ""));

/** A real age, or a stable made-up one for seed data only. null means: keep them out of Dating. */
export function datingAgeOf(u: { _id?: unknown; age?: unknown; phone?: unknown; avatarSeed?: unknown }): number | null {
  if (typeof u.age === "number") return u.age;
  return isSeedUser(u) ? 22 + (hashString(String(u.avatarSeed ?? u._id)) % 13) : null;
}

/** Venue names that are keyboard mash: under 3 letters, no vowels, or one short chunk repeated ("avavav"). */
export function isJunkName(name: string): boolean {
  const l = name.toLowerCase().replace(/[^\p{L}]/gu, "");
  return l.length < 3 || !/[aeiouyàáâäéèêëíïîóôöúùûü]/.test(l) || /^(.{1,3})\1+$/.test(l);
}

/** The area to print after a venue, or "" when the name already says it. */
export const areaFor = (name: string, area?: string) =>
  area && !name.toLowerCase().includes(area.toLowerCase()) ? area : "";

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
