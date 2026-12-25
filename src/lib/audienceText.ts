import { WORK_KINDS, fieldLabel, type Field, type WorkKind } from "./work";

export type Who = "everyone" | "followers" | "friends";
export type Audience = { who: Who; kinds: WorkKind[]; fields: Field[] };
export const ANYONE: Audience = { who: "everyone", kinds: [], fields: [] };
export const WHO: { id: Who; label: string; line: string }[] = [
  { id: "everyone", label: "Everyone nearby", line: "People on Spot in your city" },
  { id: "followers", label: "Friends and followers", line: "People who follow you, and your friends" },
  { id: "friends", label: "Friends only", line: "Just people you've both added" },
];
/** One tap for the groups people ask for most. */
export const PRESETS: { label: string; kinds: WorkKind[]; fields: Field[] }[] = [
  { label: "Tech students", kinds: ["student"], fields: ["tech"] },
  { label: "Anyone into tech", kinds: [], fields: ["tech"] },
  { label: "Working professionals", kinds: ["working"], fields: [] },
  { label: "Founders", kinds: ["founder"], fields: [] },
];
export const samePick = (a: { kinds: string[]; fields: string[] }, b: { kinds: string[]; fields: string[] }) => [...a.kinds].sort().join() === [...b.kinds].sort().join() && [...a.fields].sort().join() === [...b.fields].sort().join();

const list = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} or ${x[x.length - 1]}`);
/** "Friends only", "Students in tech", "Followers in design or tech". null when there's nothing to say. */
export function audienceLabel(a: Partial<Audience> | null | undefined): string | null {
  const who = a?.who ?? "everyone";
  const kinds = (a?.kinds ?? []).map((k) => WORK_KINDS.find((x) => x.id === k)?.many ?? k);
  const fields = (a?.fields ?? []).map((f) => fieldLabel(f).toLowerCase());
  if (!kinds.length && !fields.length) return who === "everyone" ? null : who === "friends" ? "Friends only" : "Friends and followers";
  const people = `${kinds.length ? list(kinds) : "People"}${fields.length ? ` in ${list(fields)}` : ""}`;
  return who === "everyone" ? people : `${people}, ${who === "friends" ? "friends only" : "friends and followers"}`;
}
