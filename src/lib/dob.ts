// Date of birth, kept as "YYYY-MM-DD". Age is always worked out from it, so it can't go stale or be bumped by hand.

export const MIN_AGE = 18;
export const MAX_AGE = 99;
const IST = 5.5 * 3600e3;

export function parseDob(v: unknown): string | null {
  const m = typeof v === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(v) : null;
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d)); // 31 Feb rolls over, so it won't match itself
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? (v as string) : null;
}

/** Whole years, on India's calendar. */
export function ageOn(dob: string, now = new Date()): number {
  const [y, m, d] = dob.split("-").map(Number);
  const t = new Date(now.getTime() + IST);
  const had = t.getUTCMonth() + 1 > m || (t.getUTCMonth() + 1 === m && t.getUTCDate() >= d);
  return t.getUTCFullYear() - y - (had ? 0 : 1);
}

export function dobProblem(v: unknown, now = new Date()): string | null {
  const dob = parseDob(v);
  if (!dob) return "Enter your full date of birth";
  const age = ageOn(dob, now);
  if (age < 0 || age > MAX_AGE) return "Check the year";
  return age < MIN_AGE ? "Spot is for people 18 and over" : null;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const dobLabel = (dob: string) => {
  const [y, m, d] = dob.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

/** Someone's age: from their date of birth, or what they typed before we asked for one. */
export function ageOf(u: { _id?: unknown; dob?: unknown; age?: unknown }): number | null {
  const dob = parseDob(u.dob);
  return dob ? ageOn(dob) : typeof u.age === "number" ? u.age : null;
}

export type Privacy = "public" | "private";
export const isPrivacy = (x: unknown): x is Privacy => x === "public" || x === "private";
/** What others see of a birth date: "14 March" on a public account, never the year. Private, or not chosen yet, shows nothing. */
export function shownBirthday(u: { _id?: unknown; dob?: unknown; privacy?: unknown }): string | null {
  const dob = u.privacy === "public" ? parseDob(u.dob) : null;
  return dob && dobLabel(dob).replace(/ \d{4}$/, "");
}
