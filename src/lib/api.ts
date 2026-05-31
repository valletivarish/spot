import { NextResponse } from "next/server";
import { getCurrentUser } from "./session";
import { loadFlags, flagContextFromUser } from "./flags-server";
import type { User } from "./types";

export const json = <T>(data: T, init?: ResponseInit) => NextResponse.json(data, init);
export const fail = (message: string, status = 400) =>
  NextResponse.json({ error: message }, { status });

/** Returns the current user or a 401 response (caller checks instanceof). */
export async function requireUser(): Promise<User | NextResponse> {
  const user = await getCurrentUser();
  if (!user) return fail("Not signed in", 401);
  return user;
}

export async function requireFounder(): Promise<User | NextResponse> {
  const user = await getCurrentUser();
  if (!user) return fail("Not signed in", 401);
  if (!user.roles?.includes("founder")) return fail("Founder access only", 403);
  return user;
}

export async function flagsFor(user: User | null) {
  return loadFlags(flagContextFromUser(user));
}

export function isResponse(x: unknown): x is NextResponse {
  return x instanceof NextResponse;
}
