// Checks for a new group. Shared by the create form (to explain) and the API (to enforce).

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const GROUP_NAME = { min: 3, max: 48 };
export const GROUP_ABOUT_MAX = 400;
/** a person can run this many groups, so one account can't flood a city */
export const MAX_GROUPS_RUN = 5;

export type GroupDraft = {
  name: string;
  category: string;
  neighborhood: string;
  description: string;
  recurringDays: string[];
  recurringTime: string;
  womenOnly: boolean;
};

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Turns a request body into a draft plus the first problem with it, if any. */
export function parseGroup(b: Record<string, unknown>, categories: string[], areas: string[], gender?: string): { draft: GroupDraft; problem: string | null } {
  const draft: GroupDraft = {
    name: clean(b.name, GROUP_NAME.max),
    category: typeof b.category === "string" ? b.category : "",
    neighborhood: clean(b.neighborhood, 60),
    description: clean(b.description, GROUP_ABOUT_MAX),
    recurringDays: Array.isArray(b.recurringDays) ? WEEKDAYS.filter((d) => (b.recurringDays as unknown[]).includes(d)) : [],
    recurringTime: typeof b.recurringTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(b.recurringTime) ? b.recurringTime : "",
    womenOnly: b.womenOnly === true,
  };
  const problem =
    draft.name.length < GROUP_NAME.min ? "Give the group a name"
    : /https?:\/\/|www\./i.test(draft.name + " " + draft.description) ? "Links aren't allowed in a group's name or about"
    : !categories.includes(draft.category) ? "Pick what the group does"
    : !draft.neighborhood || (areas.length > 0 && !areas.includes(draft.neighborhood)) ? "Pick where it meets"
    : draft.recurringDays.length > 0 && !draft.recurringTime ? "Pick a time for the meetups"
    : draft.womenOnly && gender !== "female" ? "Only women can start a women-only group"
    : null;
  return { draft, problem };
}
