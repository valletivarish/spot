import { createHmac, timingSafeEqual } from "node:crypto";


export const SESSION_COOKIE = "spot_session";

// The cookie is "<userId>.<hmac>", so nobody can become someone else by pasting an id.
// Production must set SESSION_SECRET; the fallback only exists for local dev.
export const SECRET = process.env.SESSION_SECRET || (process.env.NODE_ENV === "production" ? "" : "spot-dev-only-secret");
export const sign = (id: string) => createHmac("sha256", SECRET).update(id).digest("base64url");

/** The user id in a session cookie, or null when it is missing, unsigned or tampered with. */
export function readSession(value: string | undefined): string | null {
  if (!value || !SECRET) return null;
  const [id, sig] = value.split(".");
  if (!id || !sig || !/^[a-f0-9]{24}$/.test(id)) return null;
  const want = Buffer.from(sign(id));
  const got = Buffer.from(sig);
  return got.length === want.length && timingSafeEqual(got, want) ? id : null;
}

