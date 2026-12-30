import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { db } from "./collections";
import type { User } from "./types";
import { LOCATED_COOKIE, SESSION_COOKIE as COOKIE, SESSION_DAYS, makeLocated, makeSession, readSession } from "./sessionToken";
import { LOCATED_MINS } from "./fix";
import { HERE_COOKIE } from "./here";

const versionOf = (u: User | null) => Number(u?.sessionVersion ?? 0);

/** Current user document (server-side), or null. A person whose account is being deleted counts as signed out, except for the delete call itself, so a half-done delete can be finished. */
export async function getCurrentUser(opts: { deleting?: boolean } = {}): Promise<User | null> {
  const jar = await cookies();
  const s = readSession(jar.get(COOKIE)?.value);
  if (!s) return null;
  const cols = await db();
  const user = await cols.users.findOne({ _id: new ObjectId(s.id) });
  if (user && versionOf(user) === s.version) return (user as { deleting?: boolean }).deleting && !opts.deleting ? null : user;
  // The account is gone or was signed out everywhere, but the proxy still trusts the cookie's signature and would
  // bounce /welcome back to /. Drop the cookie here, so that can't loop even if the page's own log out call fails.
  try {
    jar.delete(COOKIE);
  } catch {} // a page can't set cookies while rendering; the next API call does it
  return null;
}

export async function setSession(userId: string): Promise<void> {
  const cols = await db();
  const user = await cols.users.findOne({ _id: new ObjectId(userId) });
  const jar = await cookies();
  jar.set(COOKIE, makeSession(userId.toLowerCase(), versionOf(user)), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
  await clearLocated(); // whoever was signed in here before, this person shares their own
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
  await clearLocated();
}

/** Their location was just checked: Friends and Dating open for a while. */
export async function setLocated(userId: string): Promise<void> {
  const jar = await cookies();
  const opts = { sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: LOCATED_MINS * 60 } as const;
  jar.set(LOCATED_COOKIE, makeLocated(userId.toLowerCase(), LOCATED_MINS), { ...opts, httpOnly: true });
  jar.set(HERE_COOKIE, "1", opts);
}
export async function clearLocated(): Promise<void> {
  const jar = await cookies();
  jar.delete(LOCATED_COOKIE);
  jar.delete(HERE_COOKIE);
}
