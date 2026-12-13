import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { db } from "./collections";
import type { User } from "./types";
import { SESSION_COOKIE as COOKIE, SECRET, readSession, sign } from "./sessionToken";

const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** Current user document (server-side), or null. */
export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const id = readSession(jar.get(COOKIE)?.value);
  if (!id) return null;
  const cols = await db();
  return cols.users.findOne({ _id: new ObjectId(id) });
}

export async function setSession(userId: string): Promise<void> {
  if (!SECRET) throw new Error("SESSION_SECRET is not set");
  const jar = await cookies();
  jar.set(COOKIE, `${userId}.${sign(userId)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}
