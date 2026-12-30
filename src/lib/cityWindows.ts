// The rooftops at the top of Home: which sky it is, and which windows are lit. Client-safe.

export type Moment = "morning" | "day" | "evening" | "night";
export function momentAt(d: Date): Moment {
  const h = d.getHours();
  return h >= 5 && h < 9 ? "morning" : h >= 9 && h < 16 ? "day" : h >= 16 && h < 19 ? "evening" : "night";
}

type Sky = { top: string; low: string; ink: string; far: string; near: string; dark: string; glow: string; cloth: string; /** sun or moon: x, y, radius */ orb: [number, number, number] };
export const SKIES: Record<Moment, Sky> = {
  morning: { top: "#ffd9b0", low: "#ffeeda", ink: "#3a1d08", far: "#e9a87c", near: "#8a4a34", dark: "#6b3626", glow: "#ff9d4d", cloth: "#fff3e4", orb: [292, 52, 20] },
  day: { top: "#a9dcf2", low: "#e2f4f3", ink: "#0d2a33", far: "#7fb6bd", near: "#245a5e", dark: "#174347", glow: "#fff2b8", cloth: "#ffffff", orb: [330, 22, 17] },
  evening: { top: "#f28a4b", low: "#ffcf7d", ink: "#2b0f05", far: "#b9502f", near: "#511f22", dark: "#381418", glow: "#ffe9a6", cloth: "#ffdcae", orb: [204, 54, 25] },
  night: { top: "#17203d", low: "#3a3f70", ink: "#ffffff", far: "#262c54", near: "#0d1226", dark: "#1d2444", glow: "#f4ecd0", cloth: "#5a618f", orb: [330, 24, 13] },
};

const grid = (x: number, y: number, cols: number, rows: number, dx = 15, dy = 17): [number, number][] => Array.from({ length: cols * rows }, (_, i) => [x + (i % cols) * dx, y + Math.floor(i / cols) * dy]);
/** Every window in the front row of buildings. */
export const WINDOWS: readonly [number, number][] = [...grid(9, 96, 4, 2), ...grid(81, 80, 4, 3), ...grid(155, 99, 4, 2), ...grid(229, 86, 4, 3), ...grid(309, 94, 5, 2)];

/** One lit window for each plan, scattered over the street and always the same ones, so a new plan adds a light and moves none. */
export function litWindows(plans: number): Set<number> {
  const n = Math.min(Math.max(0, Math.floor(plans)), WINDOWS.length);
  // 7 shares no factor with the number of windows, so stepping by it visits each once
  return new Set(Array.from({ length: n }, (_, i) => (i * 7 + 3) % WINDOWS.length));
}

/** The list of plans stops here, so past it we only know there are at least this many. */
export const MOST = 40;
export const plansLine = (n: number) => (n >= MOST ? `${MOST}+ windows lit, ${MOST}+ plans near you` : n === 0 ? "No windows lit yet. Be the first plan" : n === 1 ? "1 window lit, 1 plan near you" : `${n} windows lit, ${n} plans near you`);
