/**
 * "Up for it now": ready-made small plans for the things people do with near-strangers:
 * a game, a jam, a walk, chai. Two taps to post, the rest is filled in sensibly.
 */

import { cityByName } from "./cities";

/** `city` is set on ideas that only make sense in one city (Marine Drive sunset, Cubbon Park run). */
export type QuickPlan = { id: string; category: string; label: string; title: string; players: number; mins: number; city?: string };

export const QUICK_PLANS: readonly QuickPlan[] = [
  { id: "cricket", category: "box-cricket", label: "Box cricket", title: "Box cricket, need players", players: 10, mins: 90 },
  { id: "football", category: "football", label: "Football", title: "5-a-side football, join in", players: 10, mins: 90 },
  { id: "badminton", category: "badminton", label: "Badminton", title: "Badminton doubles, anyone?", players: 4, mins: 60 },
  { id: "boardgames", category: "board-games", label: "Board games", title: "Board games and chai", players: 6, mins: 120 },
  { id: "jam", category: "music-jam", label: "Jam session", title: "Open jam, bring what you play", players: 6, mins: 120 },
  { id: "gaming", category: "gaming", label: "Gaming", title: "Gaming night, all levels", players: 6, mins: 120 },
  { id: "chai", category: "cafe", label: "Chai & chat", title: "Chai and a chat, new faces welcome", players: 6, mins: 60 },
  { id: "walk", category: "running", label: "Evening walk", title: "Easy evening walk", players: 8, mins: 60 },
  { id: "ideas", category: "networking", label: "Share ideas", title: "Ideas over coffee: bring one, hear five", players: 8, mins: 90 },
];

/** The city's own ideas first, then the everyday ones. */
export function quickPlansFor(city: unknown): QuickPlan[] {
  const c = cityByName(city);
  const local = (c?.local ?? []).map((l, i) => ({ ...l, id: `${c!.id}-${i}`, city: c!.name }));
  return [...local, ...QUICK_PLANS];
}

export const quickPlan = (id: string) => QUICK_PLANS.find((q) => q.id === id) ?? null;

export type QuickTime = { id: "soon" | "evening" | "morning"; label: string; at: Date };

/** When the plan could start, from now: in about an hour (rounded up to :00 or :30), this evening, tomorrow morning. */
export function quickTimes(now = new Date()): QuickTime[] {
  const soon = new Date(now.getTime() + 60 * 6e4);
  soon.setSeconds(0, 0);
  const m = soon.getMinutes();
  if (m !== 0 && m !== 30) soon.setMinutes(m < 30 ? 30 : 60);
  const out: QuickTime[] = [{ id: "soon", label: `In an hour · ${clock(soon)}`, at: soon }];
  const evening = new Date(now);
  evening.setHours(19, 0, 0, 0);
  // only offer "this evening" if it is still a couple of hours away and isn't the same as "soon"
  if (evening.getTime() - now.getTime() >= 2 * 36e5) out.push({ id: "evening", label: "This evening · 7 pm", at: evening });
  const morning = new Date(now);
  morning.setDate(morning.getDate() + 1);
  morning.setHours(7, 0, 0, 0);
  out.push({ id: "morning", label: "Tomorrow · 7 am", at: morning });
  return out;
}

export function clock(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}

export const clampPlayers = (n: number) => Math.min(30, Math.max(2, Math.round(n)));
