/** "New to the city": who counts as new, and the first-week path for them. */

export const TENURES = [
  { id: "new", label: "Just moved here" },
  { id: "year", label: "Under a year" },
  { id: "local", label: "A while / grew up here" },
] as const;
export type Tenure = (typeof TENURES)[number]["id"];

export const isTenure = (v: unknown): v is Tenure => TENURES.some((t) => t.id === v);

/** How long someone shows as new to others: long enough to settle in, short enough not to become a label. */
export const NEW_FOR_DAYS = 90;

export function isNewcomer(u: { cityTenure?: unknown; createdAt?: Date | string }, now = Date.now()): boolean {
  if (u.cityTenure !== "new" && u.cityTenure !== "year") return false;
  if (!u.createdAt) return false;
  return now - new Date(u.createdAt).getTime() < NEW_FOR_DAYS * 864e5;
}

export type FirstWeekStep = { id: "group" | "plan" | "friend"; title: string; line: string; href: string; done: boolean };

export function firstWeekSteps(c: { groupsJoined: number; plansJoined: number; friendCount: number }): FirstWeekStep[] {
  return [
    { id: "group", title: "Join a group near you", line: "Runners, readers, gamers. Your regulars start here.", href: "/meet/groups", done: c.groupsJoined > 0 },
    { id: "plan", title: "Go to one plan", line: "Pick something small this week. Everyone there is new to someone.", href: "/meet/plans", done: c.plansJoined > 0 },
    { id: "friend", title: "Make your first friend", line: "Say hi to someone you met, or someone into the same things.", href: "/meet/nearby?tab=people", done: c.friendCount > 0 },
  ];
}
