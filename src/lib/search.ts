// Small, pure helpers for search, so they can be tested without a database.

/** Text typed by a person, safe to put inside a RegExp. */
export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Activity ids whose label or id contains the query: "cricket" → box-cricket, "board" → board-games. */
export function categoriesFor(q: string, cats: { id: string; label: string }[]): string[] {
  const t = q.trim().toLowerCase();
  if (t.length < 3) return [];
  return cats.filter((c) => c.label.toLowerCase().includes(t) || c.id.replace(/-/g, " ").includes(t)).map((c) => c.id);
}

const KEY = "spot_recent_searches";
const listeners = new Set<() => void>();

/** For useSyncExternalStore: the raw stored list, so the snapshot is a stable string. */
export const recentStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  snapshot: () => {
    try {
      return localStorage.getItem(KEY) ?? "[]";
    } catch {
      return "[]";
    }
  },
  server: () => "[]",
};

export function parseRecent(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

/** Your last few searches, newest first (this device only). */
export const readRecent = () => parseRecent(recentStore.snapshot());

export function saveRecent(q: string): string[] {
  const t = q.trim();
  if (t.length < 2) return readRecent();
  const next = [t, ...readRecent().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((fn) => fn());
  return next;
}

export function clearRecent() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((fn) => fn());
}
