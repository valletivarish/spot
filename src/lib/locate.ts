"use client";

import { LOC_TEXT, type Fix, type LocCode } from "./fix";
import { HERE_COOKIE } from "./here";

export type Located = { city: string; neighborhood: string; state: string; moved: boolean };
export type LocateCode = LocCode | "inside" | "off" | "denied" | "lost" | "offline";

const TEXT: Record<Exclude<LocateCode, LocCode>, { title: string; line: string }> = {
  inside: { title: "Open Spot in your browser", line: "You're viewing Spot inside another app, and that app blocks location. Copy the link and open it in Chrome or Safari." },
  off: { title: "This browser can't share your location", line: "Open Spot in Chrome or Safari on your phone." },
  denied: { title: "Location is blocked", line: "Spot runs on where you are, so it can't open without it." },
  lost: { title: "We couldn't find you", line: "Check that location is switched on in your phone's settings, then try again." },
  offline: { title: "No connection", line: "Check your internet and try again." },
};
export const locateText = (c: LocateCode) => (c in TEXT ? TEXT[c as keyof typeof TEXT] : LOC_TEXT[c as LocCode]);

/** A page opened inside another app (a link tapped in Instagram, say) has no location switch of its own to turn on. */
export const insideApp = (ua: string) => /Electron\/|Claude\/|Instagram|FBAN|FBAV|FB_IAB|Snapchat|LinkedInApp|Line\/|; wv\)/.test(ua);
/** What a refusal means here: something to switch on, or the wrong place to be. */
export const refused = (ua: string): LocateCode => (insideApp(ua) ? "inside" : "denied");

export class LocateError extends Error {
  constructor(public code: LocateCode, message?: string) {
    super(message ?? locateText(code).title);
  }
}

/** The browser's own location functions say "[native code]"; ones put there by a fake-location extension don't. */
// ponytail: an app wrapper that swaps in its own location bridge (Capacitor and the like) would trip this; exempt it when there is one
function tampered(): boolean {
  const g = navigator.geolocation;
  const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
  const native = (f: unknown) => typeof f === "function" && /\{\s*\[native code\]\s*\}\s*$/.test(Function.prototype.toString.call(f));
  return own(navigator, "geolocation") || own(g, "getCurrentPosition") || !native(g.getCurrentPosition) || !native(Function.prototype.toString);
}

/** One fresh position from the phone, never a remembered one. */
export function readPosition(): Promise<Fix> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) return reject(new LocateError("off"));
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => resolve({ lat: c.latitude, lng: c.longitude, accuracy: c.accuracy, tampered: tampered() }),
      (e) => reject(new LocateError(e.code === e.PERMISSION_DENIED ? refused(navigator.userAgent) : "lost")),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}

/** Asks where you are and saves it. The server checks it and names the place. */
export async function locateMe(): Promise<Located> {
  const fix = await readPosition();
  const r = await fetch("/api/me/location", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(fix) }).catch(() => null);
  if (!r) throw new LocateError("offline");
  const d = await r.json().catch(() => ({}));
  if (r.ok) return d;
  throw d.code ? new LocateError(d.code) : new LocateError("lost", typeof d.error === "string" ? d.error : undefined);
}

export const isHere = () => document.cookie.split("; ").some((c) => c.startsWith(`${HERE_COOKIE}=`));
