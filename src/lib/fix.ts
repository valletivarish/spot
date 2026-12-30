import { distanceKm, type LatLng } from "./geo";

// Is this really where the phone is? A browser can't prove it, so these checks catch the usual ways of faking it:
// a tool that replaced the browser's location function, a spot typed in by hand, a guess from the internet
// connection, a foreign network, and moving faster than a plane. Only a native app can ask the phone itself.

export type Fix = LatLng & { accuracy: number; tampered: boolean };
/** Why a location wasn't accepted. */
export type LocCode = "invalid" | "coarse" | "fake" | "jump" | "vpn" | "abroad" | "held" | "unnamed";

export const MAX_ACCURACY_M = 5000; // phones say 5 to 100 m; a guess from the network says tens of km
export const MAX_KMH = 1000; // a plane, with room to spare
export const STRIKES = 3; // fake tries in a day before a rest
export const HOLD_HOURS = 24;
/** How long one location counts. The app refreshes it well before this while it's open. */
export const LOCATED_MINS = 120;

/** What the browser sent, or null when it isn't a position at all. */
export function readFix(b: unknown): Fix | null {
  const { lat, lng, accuracy, tampered } = (b ?? {}) as Record<string, unknown>;
  if (typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng, accuracy: typeof accuracy === "number" ? accuracy : NaN, tampered: tampered === true };
}

/** Real positions come with a dozen decimals. 4 or fewer on both is a spot copied from a map. */
const typed = (x: number) => Math.abs(x * 1e4 - Math.round(x * 1e4)) < 1e-6;

export function fixProblem(f: Fix): "fake" | "coarse" | null {
  if (f.tampered || !(f.accuracy > 0) || (typed(f.lat) && typed(f.lng))) return "fake";
  return f.accuracy > MAX_ACCURACY_M ? "coarse" : null;
}

/** Too far from the last accepted place for the time that passed. */
export function tooFast(from: (LatLng & { at: Date }) | null, to: LatLng, now: Date): boolean {
  const km = from && distanceKm(from, to);
  if (!from || km == null || km < 60) return false; // nearby jumps are phones correcting themselves
  return km - 20 > (Math.max(0, now.getTime() - from.at.getTime()) / 36e5) * MAX_KMH;
}

/** The country of the network, from the host in front of us. Unknown (null) when there is none, as on localhost. */
export function networkCountry(h: Headers): string | null {
  const c = (h.get("cf-ipcountry") ?? h.get("x-vercel-ip-country") ?? "").toUpperCase();
  return /^[A-Z][A-Z0-9]$/.test(c) && c !== "XX" ? c : null;
}

export const LOC_TEXT: Record<LocCode, { title: string; line: string }> = {
  invalid: { title: "We couldn't read your location", line: "Try again in a moment." },
  coarse: { title: "Turn on precise location", line: "We can only see roughly where you are. Switch on precise location (GPS) for your browser, or step near a window, then try again." },
  fake: { title: "This doesn't look like your real location", line: "Turn off any fake location app, browser extension or developer setting, then try again. After 3 tries your account rests for a day." },
  jump: { title: "You moved impossibly fast", line: "This place is too far from where you were a moment ago. If you use a fake location app, turn it off. If you just landed, try again soon." },
  vpn: { title: "Turn off your VPN", line: "Your internet looks like it's coming from another country. Spot needs to see where you really are." },
  abroad: { title: "Spot is only in India for now", line: "You seem to be outside India. Everything will be here when you're back." },
  held: { title: "Your account is resting", line: "We saw several fake locations, so Spot is paused on this account for a day. Settings and your chats still work." },
  unnamed: { title: "We couldn't find your city", line: "The map didn't answer. Check your connection and try again." },
};
