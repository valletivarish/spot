// The everyday moments a Friends post can be tagged with. Shared by the composer, the
// post card and the API (which only accepts these ids).
export const MOMENTS = [
  { id: "morning", label: "Morning" },
  { id: "workout", label: "Workout" },
  { id: "eats", label: "Eats" },
  { id: "work", label: "Work" },
  { id: "move", label: "On the move" },
  { id: "night", label: "Night" },
] as const;
export type MomentId = (typeof MOMENTS)[number]["id"];
export const isMoment = (x: unknown): x is MomentId => MOMENTS.some((m) => m.id === x);
export const momentLabel = (id?: string | null) => MOMENTS.find((m) => m.id === id)?.label ?? null;
