"use client";

// Where to land after signing in, when you arrived through a shared plan link.
const KEY = "spot:next";
const SAFE = /^\/meet\/plans\/[a-f0-9]{24}$/;

export function rememberNext(path: string) {
  try {
    if (SAFE.test(path)) localStorage.setItem(KEY, path);
  } catch {}
}

/** The saved destination, once; anything that isn't a plan page is ignored. */
export function takeNext(fallback: string): string {
  try {
    const v = localStorage.getItem(KEY);
    localStorage.removeItem(KEY);
    return v && SAFE.test(v) ? v : fallback;
  } catch {
    return fallback;
  }
}
