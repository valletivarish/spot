import type { Db } from "mongodb";
import { isDemoSeed } from "./photos";
import { allow } from "./rateLimit";
import { isDemoPhone } from "./rollForward";

/**
 * One spelling per number, so "+91 90000 00001" and "9000000001" are the same account. Indian mobiles
 * only, or "" (never the last 10 digits of a longer number: a +1 number would open someone else's account).
 */
export function normalizePhone(raw: unknown): string {
  // \p{Cf}: the invisible characters phones add around a number copied from contacts; \p{Pd}: any dash
  return /^(?:\+?91|0)?([6-9]\d{9})$/.exec(String(raw ?? "").replace(/[\s().\p{Pd}\p{Cf}]/gu, ""))?.[1] ?? "";
}

export const DEMO_CODE = "123456";

/**
 * Who the fixed demo code can sign in. Off production, anyone. In production only when the deploy turns it on,
 * and then only seeded demo people who aren't founders: never a new number, a real person or the founder console.
 */
export function demoCodeOpens(u: Record<string, unknown> | null, env: Record<string, string | undefined> = process.env): boolean {
  if (env.NODE_ENV !== "production") return true;
  if (env.SPOT_DEMO_OTP !== "1" || !u) return false;
  return isDemoSeed(u.avatarSeed) && isDemoPhone(u.phone) && !(Array.isArray(u.roles) && u.roles.includes("founder"));
}

/** Counts one sign-in request against the phone and the IP. Phone networks share IPs between many people, so that limit is loose. */
export async function signInAllowed(d: Db, req: Request, action: "start" | "verify", phone: string): Promise<boolean> {
  // the last address is the one our own proxy added; the ones before it can be made up by the sender
  // ponytail: assumes one proxy in front of the app; with two, everyone shares the inner one's address, so read further left
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",").pop()!.trim().slice(0, 64) || "none";
  return (await allow(d, `${action}-ip:${ip}`, 200, 900)) && (await allow(d, `${action}:${phone}`, 10, 900));
}
