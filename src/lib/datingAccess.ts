// Spot is for friends first. Dating is a separate space you step into on purpose:
// nobody is in it until they choose to join, and it stays out of the way until then.

export type DatingStatus = "new" | "on" | "paused";

/** new = never joined; on = in Discover; paused = joined, but hidden for now (matches kept). */
export function datingStatus(u: { datingJoinedAt?: unknown; datingOff?: unknown }): DatingStatus {
  if (!u.datingJoinedAt) return "new";
  return u.datingOff ? "paused" : "on";
}

// Agreed to before joining; shown again in the join flow so people know what they signed up to.
export const PLEDGES = [
  { id: "kind", title: "Be kind and be real", line: "Your own photos, your real age, no games." },
  { id: "public", title: "First meet in a public place", line: "A cafe, a park, a plan. Tell a friend where you're going." },
  { id: "no", title: "No means no", line: "Take a pass or a quiet goodbye gracefully. Harassment gets you removed." },
] as const;

export const GENDERS = ["female", "male", "nonbinary"] as const;
export const SEEKING = ["women", "men", "everyone"] as const;

export type JoinInput = { age?: unknown; gender?: unknown; seeking?: unknown; pledges?: unknown };

/** Why this join can't go ahead, in words for the person, or null if it can. */
export function joinProblem(b: JoinInput): string | null {
  const age = Number(b.age);
  if (!Number.isInteger(age)) return "Add your date of birth first";
  if (age < 18) return "Dating on Spot is for people 18 and over";
  if (age > 99) return "Check your age";
  if (!GENDERS.includes(b.gender as (typeof GENDERS)[number])) return "Pick how you identify";
  if (!SEEKING.includes(b.seeking as (typeof SEEKING)[number])) return "Pick who you'd like to meet";
  const agreed = new Set(Array.isArray(b.pledges) ? b.pledges : []);
  if (!PLEDGES.every((p) => agreed.has(p.id))) return "Agree to the Spot promise to continue";
  return null;
}

/** Saved with a new gender: when it was changed, if they had already chosen one. A first choice isn't a change. */
export function genderChange(me: { gender?: unknown; genderChangedAt?: unknown }, next: unknown): { genderChangedAt?: Date } {
  const chosen = GENDERS.includes(me.gender as (typeof GENDERS)[number]) || Boolean(me.genderChangedAt); // or cleared it since
  return chosen && next !== me.gender ? { genderChangedAt: new Date() } : {};
}
