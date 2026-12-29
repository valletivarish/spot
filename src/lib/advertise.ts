// "Advertise on Spot": checks that keep the application path for real businesses only.
// Each check is cheap for a real shop and tedious for someone who's only fooling around:
// real registration numbers or a real map listing, a real phone, time spent reading the
// rules, and a person from our team who calls before anything goes live.

import type { Reach } from "./adTargeting";
import { httpsUrl } from "./adHref";

export const MIN_FILL_SECONDS = 45; // the form can't be done faster by someone who read it
export const MAX_FILL_HOURS = 6;
export const MAX_REJECTIONS = 2; // after that, write to us instead
export const BUSINESS_KINDS = [
  { id: "cafe", label: "Cafe" },
  { id: "restaurant", label: "Restaurant" },
  { id: "pub", label: "Pub or bar" },
  { id: "gym", label: "Gym or studio" },
  { id: "turf", label: "Turf or sports venue" },
  { id: "gaming", label: "Gaming or board-game cafe" },
  { id: "mall", label: "Mall or store" },
  { id: "events", label: "Events or classes" },
  { id: "other", label: "Something else" },
] as const;

export type ProofKind = "gstin" | "fssai" | "udyam" | "maps";
export const PROOFS: { id: ProofKind; label: string; hint: string; example: string }[] = [
  { id: "gstin", label: "GSTIN", hint: "15 characters, on your GST certificate", example: "36ABCDE1234F1Z5" },
  { id: "fssai", label: "FSSAI licence", hint: "14 digits, for food businesses", example: "13623011000123" },
  { id: "udyam", label: "Udyam (MSME) number", hint: "On your Udyam certificate", example: "UDYAM-TS-02-0012345" },
  { id: "maps", label: "Google Maps listing", hint: "The share link of your business on Google Maps", example: "https://maps.app.goo.gl/…" },
];

/** GSTIN: 2-digit state, PAN (5 letters, 4 digits, letter), entity digit, 'Z', check character. */
const GSTIN = /^(0[1-9]|[1-3]\d)[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const FSSAI = /^[12]\d{13}$/;
const UDYAM = /^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/;
const MAPS = /^https:\/\/(maps\.app\.goo\.gl\/[\w-]+|goo\.gl\/maps\/[\w-]+|(www\.)?google\.(com|co\.in)\/maps\/\S+|maps\.google\.(com|co\.in)\/\S+)$/;

/** The 15th GSTIN character is a checksum of the first 14 (base-36, alternating weights). */
export function gstinChecksumOk(g: string) {
  const C = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const p = C.indexOf(g[i]) * (i % 2 ? 2 : 1);
    sum += Math.floor(p / 36) + (p % 36);
  }
  return C[(36 - (sum % 36)) % 36] === g[14];
}

export function normalizeProof(kind: ProofKind, v: string) {
  const t = v.trim();
  return kind === "maps" ? t : t.toUpperCase().replace(/\s+/g, "");
}

export function proofProblem(kind: unknown, value: unknown): string | null {
  if (typeof kind !== "string" || !PROOFS.some((p) => p.id === kind)) return "Choose how we can check your business";
  const v = normalizeProof(kind as ProofKind, typeof value === "string" ? value : "");
  if (kind === "gstin") return GSTIN.test(v) && gstinChecksumOk(v) ? null : "That GSTIN doesn't look right. Check it on your certificate";
  if (kind === "fssai") return FSSAI.test(v) ? null : "An FSSAI licence number is 14 digits";
  if (kind === "udyam") return UDYAM.test(v) ? null : "A Udyam number looks like UDYAM-TS-02-0012345";
  return MAPS.test(v) ? null : "Paste the share link from Google Maps (maps.app.goo.gl/…)";
}

/** Indian mobile: 10 digits starting 6-9, with an optional +91 or 0 in front. */
export function cleanPhone(v: unknown) {
  const d = String(v ?? "").replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
/** a name or line that's mostly the same character, or keyboard mash, is not a business */
export const looksJunk = (s: string) => {
  const t = s.toLowerCase().replace(/[^a-z]/g, "");
  if (t.length < 3) return true;
  const top = Math.max(...[...new Set(t)].map((c) => t.split(c).length - 1));
  return top / t.length > 0.5 || /(asdf|qwer|zxcv|hjkl|xxx)/.test(t) || !/[aeiouy]/.test(t);
};

export type Application = {
  reach: Reach;
  name: string;
  kind: string;
  area: string;
  address: string;
  contactName: string;
  phone: string;
  proofKind: ProofKind;
  proof: string;
  about: string;
};

/** Reads a submitted application. `startedAt` is when the server saw the form opened. */
export function checkApplication(b: Record<string, unknown>, opts: { startedAt?: Date | null; now?: Date; areas?: string[] }): { app: Application; problem: string | null } {
  const now = opts.now ?? new Date();
  const app: Application = {
    reach: (["nearby", "interest", "everyone"] as const).find((r) => r === b.reach) ?? ("" as Reach),
    name: text(b.name, 80),
    kind: typeof b.kind === "string" ? b.kind : "",
    area: text(b.area, 60),
    address: text(b.address, 200),
    contactName: text(b.contactName, 60),
    phone: cleanPhone(b.phone) ?? "",
    proofKind: b.proofKind as ProofKind,
    proof: typeof b.proofKind === "string" && typeof b.proof === "string" ? normalizeProof(b.proofKind as ProofKind, b.proof).slice(0, 300) : "",
    about: text(b.about, 300),
  };
  const secs = opts.startedAt ? (now.getTime() - opts.startedAt.getTime()) / 1000 : -1;
  const problem =
    typeof b.website === "string" && b.website.length > 0 ? "Something went wrong. Try again" // the hidden field only bots fill
    : secs < 0 || secs > MAX_FILL_HOURS * 3600 ? "This form expired. Start again"
    : secs < MIN_FILL_SECONDS ? "Take a moment to read each step before you send it"
    : !app.reach ? "Choose who should see your ads"
    : app.name.length < 3 || looksJunk(app.name) ? "Enter your business's real name"
    : !BUSINESS_KINDS.some((k) => k.id === app.kind) ? "Pick what kind of business it is"
    : !app.area || (opts.areas?.length ? !opts.areas.includes(app.area) : false) ? "Pick the area your business is in"
    : app.address.length < 10 || looksJunk(app.address) ? "Enter the full address, as on Google Maps"
    : app.contactName.length < 2 || looksJunk(app.contactName) ? "Enter the name of the person we should call"
    : !app.phone ? "Enter a 10-digit mobile number we can call"
    : proofProblem(b.proofKind, b.proof)
    ?? (/https?:\/\//i.test(app.name + app.address + app.about) ? "Leave links out (except the Maps link)"
    : b.agree !== true ? "Please agree to the advertising rules"
    : null);
  return { app, problem };
}

/** Reads the words, money and link of a new ad (targetProblem checks who sees it). Amounts are in paise. */
export function checkAd(b: Record<string, unknown>) {
  const rate = typeof b.rateCents === "number" ? b.rateCents : NaN;
  const budget = typeof b.budgetCents === "number" ? b.budgetCents : NaN;
  const link = b.ctaHref == null || b.ctaHref === "" ? "" : httpsUrl(b.ctaHref);
  const ad = {
    headline: text(b.headline, 80),
    body: text(b.body, 160),
    ctaLabel: text(b.ctaLabel, 24) || "Learn more",
    ctaHref: link ?? "", // empty: the ad opens the business on Maps
    rateCents: Math.round(rate),
    budgetCents: Math.round(budget),
  };
  const problem =
    !ad.headline ? "Add a headline"
    : !(rate >= 100 && rate <= 5000) ? "Per click must be Rs 1 to Rs 50"
    : !(budget >= 10000 && budget <= 10000000) ? "Budget must be Rs 100 to Rs 1,00,000"
    : link === null ? "Link must be a full web address starting with https://"
    : link.length > 500 ? "That link is too long. Use one under 500 characters"
    : null;
  return { ad, problem };
}
