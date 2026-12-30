import { ageOf } from "./dob";
import type { Db } from "mongodb";
import type { DatingPrompt } from "./types";
import { isDemoSeed } from "./photos";
import { hashString } from "./utils";

// Prompt library, grouped like Hinge's so everyone finds something that fits them.
// People can also write their own question (cleanPrompts accepts any short q).
export const PROMPT_GROUPS: readonly { label: string; prompts: readonly string[] }[] = [
  { label: "About me", prompts: ["My simple pleasures", "I geek out on", "A life goal of mine", "My most irrational fear", "The way to win me over is", "I'm weirdly attracted to", "Typical Sunday", "I recently discovered that"] },
  { label: "Let's chat about", prompts: ["Ask me about", "Teach me something about", "Change my mind about", "Let's debate this topic", "The one thing you should know about me is", "Two truths and a lie"] },
  { label: "Date vibes", prompts: ["Together, we could", "My ideal first date", "I'll know it's going well if", "Let's make sure we're on the same page about", "I'll pick the place if you", "The fastest way to my heart is"] },
  { label: "Getting personal", prompts: ["Green flag I look for", "We'll get along if you", "I won't shut up about", "My love language is", "Something I'll never get tired of", "I'm looking for"] },
  { label: "Around town", prompts: ["My favourite spot in the city", "Best chai in the city is at", "Best late-night food near me", "A perfect Sunday looks like", "My go-to weekend plan", "Underrated place you should try"] },
  { label: "Filmy", prompts: ["The film that feels like my love story", "The song I'd play on a long drive", "If we were a film, it would be called", "The most filmy thing I've ever done", "Who always makes me laugh on screen"] },
  { label: "Hot takes", prompts: ["My most controversial food opinion", "Unpopular opinion", "I'll fall for you if", "Biggest risk I've taken", "Dating me is like"] },
];
export const DATING_PROMPTS: readonly string[] = PROMPT_GROUPS.flatMap((g) => g.prompts);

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
// the number range alone proves nothing (a real person can have one), so the avatar seed has to be a demo name too
export const isSeedUser = (u: { phone?: unknown; age?: unknown; avatarSeed?: unknown }) => u.age == null && SEED_PHONE.test(String(u.phone ?? "")) && isDemoSeed(u.avatarSeed);

/** A real age, or a stable made-up one for seed data only. null means: keep them out of Dating. */
export function datingAgeOf(u: { _id?: unknown; dob?: unknown; age?: unknown; phone?: unknown; avatarSeed?: unknown }): number | null {
  const age = ageOf(u);
  if (age != null) return age;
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
    const q = (typeof p?.q === "string" ? p.q : "").trim().replace(/\s+/g, " ").slice(0, 80);
    const a = (typeof p?.a === "string" ? p.a : "").trim().slice(0, 120);
    if (!a || q.length < 3 || seen.has(q)) continue; // library or their own question
    seen.add(q);
    out.push({ q, a });
    if (out.length === MAX_PROMPTS) break;
  }
  return out;
}
