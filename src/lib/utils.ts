import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Stable 32-bit hash from a string. */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministic warm colour for an avatar/cover from a seed string.
 * Stays inside the "Daylight" warm palette (corals, ambers, greens, dusk).
 */
const GRADIENT_PAIRS: [string, string][] = [
  ["#FF7A59", "#FF5A3C"], // coral
  ["#FFB347", "#FF7A59"], // amber → coral
  ["#34D9A0", "#0E9E6E"], // turf green
  ["#FF8FA3", "#FF5A3C"], // rose → coral
  ["#FFC861", "#F2933C"], // sun
  ["#5BC8C0", "#0E9E6E"], // teal → green
  ["#A78BFA", "#7C6BE8"], // dusk (sparingly)
  ["#FF9E7D", "#E8643C"], // peach
];

export function avatarGradient(seed: string): { from: string; to: string; css: string } {
  const [from, to] = GRADIENT_PAIRS[hashString(seed) % GRADIENT_PAIRS.length];
  return { from, to, css: from };
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("");
}

export function formatKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

/** Haversine distance in km between two [lng,lat] points. */
export function distanceKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function relativeTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const diff = (Date.now() - d.getTime()) / 1000;
  const future = diff < 0;
  const s = Math.abs(diff);
  const fmt = (n: number, unit: string) =>
    future ? `in ${n}${unit}` : `${n}${unit} ago`;
  if (s < 60) return future ? "soon" : "just now";
  if (s < 3600) return fmt(Math.round(s / 60), "m");
  if (s < 86400) return fmt(Math.round(s / 3600), "h");
  if (s < 604800) return fmt(Math.round(s / 86400), "d");
  return (typeof iso === "string" ? new Date(iso) : iso).toLocaleDateString();
}

// Fixed locale + timezone so server (Node) and client (browser) render
// identical strings, avoids React hydration mismatches. App is India-first.
const TZ = "Asia/Kolkata";
const timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: TZ });
const dowFmt = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: TZ });
const monFmt = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: TZ });
const dayFmt = new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone: TZ });

export function formatTimeRange(startISO: string | Date, durationMins: number): string {
  const start = typeof startISO === "string" ? new Date(startISO) : startISO;
  const end = new Date(start.getTime() + durationMins * 60000);
  return `${timeFmt.format(start)} - ${timeFmt.format(end)}`;
}

export function formatDay(startISO: string | Date): { dow: string; day: string; mon: string } {
  const d = typeof startISO === "string" ? new Date(startISO) : startISO;
  return { dow: dowFmt.format(d), day: dayFmt.format(d), mon: monFmt.format(d) };
}

export function spotsLeft(capacity: number, going: number): number {
  return Math.max(0, capacity - going);
}


/** Who someone wants to see in Dating. Unset means the usual default for their gender. */
export function seekingOf(u: { seeking?: string; gender?: string }): "women" | "men" | "everyone" {
  if (u.seeking === "women" || u.seeking === "men" || u.seeking === "everyone") return u.seeking;
  return u.gender === "male" ? "women" : u.gender === "female" ? "men" : "everyone";
}

/** True when b is someone a wants to see, given b's gender. */
export function wants(a: { seeking?: string; gender?: string }, b: { gender?: string }): boolean {
  const s = seekingOf(a);
  return s === "everyone" || (s === "women" ? b.gender === "female" : b.gender === "male");
}

export const AGE_MIN = 18;
export const AGE_MAX = 60;
/** The age range someone wants to see in Dating, clamped and ordered. */
export function ageRangeOf(u: { datingAge?: unknown }): [number, number] {
  const r = Array.isArray(u.datingAge) ? u.datingAge.map(Number) : [];
  const lo = Math.max(AGE_MIN, Math.min(AGE_MAX, r[0] || AGE_MIN));
  const hi = Math.max(lo, Math.min(AGE_MAX, r[1] || 45));
  return [lo, hi];
}
