import { sharedFilms } from "./films";

// The extra details a Dating profile carries, what two people have in common, and filters.
// Everything here is optional: people share what they're comfortable with.

type Opt = { id: string; label: string };

export const PROFESSIONS: readonly Opt[] = [
  { id: "software", label: "Software & IT" },
  { id: "doctor", label: "Doctor & Healthcare" },
  { id: "engineer", label: "Engineering" },
  { id: "design", label: "Design & Creative" },
  { id: "business", label: "Business & Finance" },
  { id: "founder", label: "Founder" },
  { id: "teacher", label: "Teaching & Research" },
  { id: "law", label: "Law" },
  { id: "media", label: "Media & Marketing" },
  { id: "govt", label: "Government & Civil services" },
  { id: "hospitality", label: "Food & Hospitality" },
  { id: "student", label: "Student" },
  { id: "other", label: "Something else" },
];

// What someone is here for. "Friends first" fits Spot: start as friends, see where it goes.
export const INTENTS: readonly (Opt & { line: string })[] = [
  { id: "partner", label: "Life partner", line: "Looking for the one" },
  { id: "long", label: "Long-term", line: "Something real and steady" },
  { id: "friends-first", label: "Friends first", line: "Start as friends, see where it goes" },
  { id: "open", label: "Figuring it out", line: "Open to seeing what happens" },
];

export const HABITS = {
  drink: { label: "Drinks", options: ["Never", "Socially", "Often"] },
  smoke: { label: "Smokes", options: ["No", "Sometimes", "Yes"] },
  workout: { label: "Works out", options: ["Most days", "Sometimes", "Rarely"] },
  diet: { label: "Food", options: ["Vegetarian", "Eggetarian", "Non-veg", "Vegan", "Jain"] },
} as const;
export type HabitKey = keyof typeof HABITS;
export const HABIT_KEYS = Object.keys(HABITS) as HabitKey[];

export const LANGUAGES: readonly string[] = ["Telugu", "Hindi", "English", "Urdu", "Tamil", "Kannada", "Malayalam", "Marathi", "Bengali", "Punjabi", "Gujarati", "Odia", "Assamese"];

export type DatingDetails = {
  profession?: string; // an id from PROFESSIONS
  jobTitle?: string; // their own words, e.g. "Cardiologist at KIMS"
  intent?: string;
  habits?: Partial<Record<HabitKey, string>>;
  languages?: string[];
  heightCm?: number;
};

const ids = (o: readonly Opt[]) => new Set(o.map((x) => x.id));
const PRO_IDS = ids(PROFESSIONS);
const INTENT_IDS = ids(INTENTS);

/** Keep only known values, trimmed; anything unexpected is dropped rather than stored. */
export function cleanDetails(input: unknown): DatingDetails {
  const b = (input ?? {}) as Record<string, unknown>;
  const out: DatingDetails = {};
  if (typeof b.profession === "string" && PRO_IDS.has(b.profession)) out.profession = b.profession;
  if (typeof b.jobTitle === "string" && b.jobTitle.trim()) out.jobTitle = b.jobTitle.trim().replace(/\s+/g, " ").slice(0, 60);
  if (typeof b.intent === "string" && INTENT_IDS.has(b.intent)) out.intent = b.intent;
  const h = (b.habits ?? {}) as Record<string, unknown>;
  const habits: Partial<Record<HabitKey, string>> = {};
  for (const k of HABIT_KEYS) if (typeof h[k] === "string" && (HABITS[k].options as readonly string[]).includes(h[k] as string)) habits[k] = h[k] as string;
  if (Object.keys(habits).length) out.habits = habits;
  if (Array.isArray(b.languages)) {
    const l = [...new Set(b.languages.filter((x): x is string => typeof x === "string" && LANGUAGES.includes(x)))];
    if (l.length) out.languages = l.slice(0, 5);
  }
  const cm = Number(b.heightCm);
  if (Number.isFinite(cm) && cm >= 120 && cm <= 230) out.heightCm = Math.round(cm);
  return out;
}

export const professionLabel = (id?: string) => PROFESSIONS.find((p) => p.id === id)?.label ?? "";
export const intentOf = (id?: string) => INTENTS.find((i) => i.id === id);

/** 170 -> 5'7" */
export function feetInches(cm: number): string {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}'${inches % 12}"`;
}

/** Short lines for the card: what you and they share, strongest first, at most four. */
export function inCommon(
  me: { details?: DatingDetails; interests?: string[]; films?: string[] },
  them: { details?: DatingDetails; interests?: string[]; films?: string[] },
  extra: { samePlans?: string[]; mutualFriends?: number; addaBoth?: number; addaSame?: number } = {},
  label: (interest: string) => string = (x) => x,
): string[] {
  const out: string[] = [];
  const a = me.details ?? {};
  const b = them.details ?? {};
  if (extra.samePlans?.length) out.push(`You were both at ${extra.samePlans[0]}`);
  if (extra.mutualFriends) out.push(extra.mutualFriends === 1 ? "1 friend in common" : `${extra.mutualFriends} friends in common`);
  if ((extra.addaBoth ?? 0) >= 3 && extra.addaSame! / extra.addaBoth! >= 0.5) out.push(`Same answer to ${extra.addaSame} of ${extra.addaBoth} Adda questions`);
  if (a.intent && a.intent === b.intent) out.push(`Both want ${intentOf(a.intent)!.label.toLowerCase()}`);
  const [film] = sharedFilms(me.films, them.films);
  if (film) out.push(`You'd both watch ${film} again`);
  const shared = (me.interests ?? []).filter((i) => (them.interests ?? []).includes(i));
  if (shared.length) out.push(shared.length === 1 ? `Both into ${label(shared[0])}` : `Both into ${label(shared[0])} + ${shared.length - 1} more`);
  const langs = (a.languages ?? []).filter((l) => l !== "English" && (b.languages ?? []).includes(l));
  if (langs.length) out.push(`Both speak ${langs[0]}`);
  if (a.habits?.diet && a.habits.diet === b.habits?.diet) out.push(`Both ${a.habits.diet.toLowerCase()}`);
  if (a.profession && a.profession === b.profession && a.profession !== "other") out.push(`Both in ${professionLabel(a.profession)}`);
  return out.slice(0, 4);
}

export type DatingFilters = {
  professions?: string[];
  intents?: string[];
  diets?: string[];
  languages?: string[];
  nonSmoker?: boolean;
  maxKm?: number; // 0 or missing = anywhere in the city
};

export function cleanFilters(input: unknown): DatingFilters {
  const b = (input ?? {}) as Record<string, unknown>;
  const pick = (v: unknown, ok: (s: string) => boolean) =>
    Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && ok(x)))] : [];
  const out: DatingFilters = {};
  const pr = pick(b.professions, (s) => PRO_IDS.has(s));
  const it = pick(b.intents, (s) => INTENT_IDS.has(s));
  const di = pick(b.diets, (s) => (HABITS.diet.options as readonly string[]).includes(s));
  const la = pick(b.languages, (s) => LANGUAGES.includes(s));
  if (pr.length) out.professions = pr;
  if (it.length) out.intents = it;
  if (di.length) out.diets = di;
  if (la.length) out.languages = la;
  if (b.nonSmoker === true) out.nonSmoker = true;
  const km = Number(b.maxKm);
  if ([5, 10, 25].includes(km)) out.maxKm = km;
  return out;
}

export const filterCount = (f: DatingFilters) =>
  (f.professions?.length ? 1 : 0) + (f.intents?.length ? 1 : 0) + (f.diets?.length ? 1 : 0) + (f.languages?.length ? 1 : 0) + (f.nonSmoker ? 1 : 0) + (f.maxKm ? 1 : 0);

/**
 * Does this person fit what you asked for? Someone who hasn't said (no profession on file,
 * say) still shows up: filters narrow by what people shared, they don't punish leaving it blank.
 */
export function passesFilters(them: { details?: DatingDetails; km?: number | null }, f: DatingFilters): boolean {
  const d = them.details ?? {};
  if (f.professions?.length && d.profession && !f.professions.includes(d.profession)) return false;
  if (f.intents?.length && d.intent && !f.intents.includes(d.intent)) return false;
  if (f.diets?.length && d.habits?.diet && !f.diets.includes(d.habits.diet)) return false;
  if (f.languages?.length && d.languages?.length && !d.languages.some((l) => f.languages!.includes(l))) return false;
  if (f.nonSmoker && d.habits?.smoke && d.habits.smoke !== "No") return false;
  if (f.maxKm && them.km != null && them.km > f.maxKm) return false;
  return true;
}
