import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { db } from "./collections";
import type { User } from "./types";

const COOKIE = "spot_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** Current user document (server-side), or null. */
export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (!id || !ObjectId.isValid(id)) return null;
  const cols = await db();
  return cols.users.findOne({ _id: new ObjectId(id) });
}

export async function setSession(userId: string): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}
