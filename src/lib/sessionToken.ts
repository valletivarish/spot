import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "spot_session";
export const SESSION_DAYS = 30;

// Production must set SESSION_SECRET; the fallback only exists for local dev. Checked on use, not on import,
// so `next build` runs without it and the first request to a badly set up server fails loudly.
function secret(): string {
  const s = process.env.SESSION_SECRET ?? "";
  if (process.env.NODE_ENV !== "production") return s || "spot-dev-only-secret";
  if (s.length < 32) throw new Error("SESSION_SECRET must be set to at least 32 characters. Make one with: openssl rand -base64 48");
  return s;
}
const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");

/**
 * The cookie is "<userId>.<expiry in seconds>.<version>.<hmac of the rest>", so nobody can become someone else by
 * pasting an id, and a copied cookie stops working. Raising user.sessionVersion signs that person out everywhere.
 */
export function makeSession(userId: string, version: number, now = Date.now()): string {
  const body = `${userId}.${Math.floor(now / 1000) + SESSION_DAYS * 86400}.${version}`;
  return `${body}.${sign(body)}`;
}

/** Who a session cookie is for, or null when it is missing, expired or tampered with. Only the server can also check the version. */
export function readSession(value: string | undefined, now = Date.now()): { id: string; version: number } | null {
  const [, body, id, exp, version, sig] = /^(([a-f0-9]{24})\.(\d{1,12})\.(\d{1,9}))\.([\w-]{43})$/.exec(value ?? "") ?? [];
  const want = Buffer.from(sign(body ?? "")); // also makes a missing secret fail for signed-out visitors
  if (!sig || !timingSafeEqual(Buffer.from(sig), want) || Number(exp) * 1000 <= now) return null;
  return { id, version: Number(version) };
}

export const LOCATED_COOKIE = "spot_located";

/** Proof that this account's location was checked lately: "<userId>.<expiry>.<hmac>". Without it the proxy keeps Friends and Dating shut. */
export function makeLocated(userId: string, mins: number, now = Date.now()): string {
  const body = `${userId}.${Math.floor(now / 1000) + mins * 60}`;
  return `${body}.${sign(`located.${body}`)}`;
}
export function isLocated(value: string | undefined, userId: string, now = Date.now()): boolean {
  const [, body, id, exp, sig] = /^(([a-f0-9]{24})\.(\d{1,12}))\.([\w-]{43})$/.exec(value ?? "") ?? [];
  if (!sig || id !== userId || Number(exp) * 1000 <= now) return false;
  return timingSafeEqual(Buffer.from(sig), Buffer.from(sign(`located.${body}`)));
}
