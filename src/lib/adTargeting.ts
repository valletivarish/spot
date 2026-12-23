/**
 * Who sees which ad. Three ways to reach people, chosen by the business:
 *
 *   nearby    a shop, cafe or mall reaching people within a few km of it
 *   interest  e.g. a box-cricket turf reaching people into box cricket, anywhere in its city
 *   everyone  a brand reaching everyone (optionally in one city)
 *
 * Context counts too: on a box-cricket group, or while starting one, box-cricket ads come first.
 * Pure so the rules are tested; the feed route only loads data and calls this.
 */
import { distanceKm, type LatLng } from "./geo";

export type Reach = "nearby" | "interest" | "everyone";
export const REACHES: { id: Reach; title: string; line: string }[] = [
  { id: "nearby", title: "People near you", line: "Only people within a few km of your shop, cafe or venue." },
  { id: "interest", title: "People into something", line: "Only people into what you offer, like box cricket or board games." },
  { id: "everyone", title: "Everyone", line: "Everyone in your city, or all of India." },
];
export const RADIUS_CHOICES = [2, 5, 10] as const;
export const MAX_AD_INTERESTS = 3;

export type AdTarget = {
  id: string;
  reach?: Reach;
  city?: string;
  location?: LatLng | null;
  radiusKm?: number;
  interests?: string[];
};

export type Viewer = {
  city?: string;
  location?: LatLng | null;
  interests: string[];
  hidden?: string[];
  /** what the screen is about: the group's or plan's category */
  context?: string;
};

export type Match = { id: string; score: number; reason: string; km: number | null; reach: Reach };

/** Old ads had no reach: a city meant local, nothing meant everyone. */
export const reachOf = (a: AdTarget): Reach => a.reach ?? "everyone";

/** Whether this person should see this ad, and why, or null. */
export function matchAd(a: AdTarget, v: Viewer, label: (cat: string) => string = (c) => c): Match | null {
  if (v.hidden?.includes(a.id)) return null;
  if (a.city && v.city && a.city !== v.city) return null;
  if (a.city && !v.city) return null;
  const reach = reachOf(a);
  const km = a.location && v.location ? distanceKm(a.location, v.location) : null;
  const wanted = a.interests ?? [];
  const fromContext = !!v.context && wanted.includes(v.context);
  const shared = wanted.find((i) => i === v.context) ?? wanted.find((i) => v.interests.includes(i));

  let score: number;
  let reason: string;
  if (reach === "nearby") {
    const radius = a.radiusKm ?? 5;
    if (km == null || km > radius) return null;
    score = 60 - km * 4;
    reason = km < 1 ? "Near you · under 1 km" : `Near you · ${km.toFixed(1)} km`;
    // a nearby ad that also fits what you're doing ranks with the best
    if (fromContext) score += 50;
  } else if (reach === "interest") {
    if (!shared) return null;
    score = fromContext ? 100 : 40;
    reason = `Because you're into ${label(shared)}`;
  } else {
    score = 10 + (fromContext ? 40 : shared ? 10 : 0);
    reason = shared ? `For ${label(shared)} fans` : a.city ? `Popular in ${a.city}` : "Sponsored";
  }
  return { id: a.id, score, reason, km, reach };
}

/**
 * The ads to show, best first, at most `limit`. Ties rotate daily (by `seed`) so the same
 * business doesn't sit on top forever.
 */
export function rankAds<T extends AdTarget>(ads: T[], v: Viewer, limit: number, seed: number, label?: (cat: string) => string) {
  const jitter = (id: string) => {
    let h = seed;
    for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return (h % 1000) / 1000; // 0..1, never enough to jump a tier
  };
  return ads
    .map((a) => ({ ad: a, m: matchAd(a, v, label) }))
    .filter((x): x is { ad: T; m: Match } => !!x.m)
    .sort((x, y) => y.m.score + jitter(y.ad.id) - (x.m.score + jitter(x.ad.id)))
    .slice(0, limit);
}

/** Checks a business's targeting before it's saved. Returns a message, or null when it's fine. */
export function targetProblem(t: { reach?: unknown; radiusKm?: unknown; interests?: unknown; hasLocation: boolean }, categories: string[]): string | null {
  if (t.reach !== "nearby" && t.reach !== "interest" && t.reach !== "everyone") return "Pick who should see your ad";
  if (t.reach === "nearby") {
    if (!t.hasLocation) return "Add your business location to reach people nearby";
    if (!RADIUS_CHOICES.includes(Number(t.radiusKm) as (typeof RADIUS_CHOICES)[number])) return "Pick 2, 5 or 10 km";
  }
  if (t.reach === "interest") {
    const list = Array.isArray(t.interests) ? t.interests : [];
    if (!list.length) return "Pick at least one interest";
    if (list.length > MAX_AD_INTERESTS) return `Pick up to ${MAX_AD_INTERESTS} interests`;
    if (!list.every((i) => typeof i === "string" && categories.includes(i))) return "Pick interests from the list";
  }
  return null;
}
