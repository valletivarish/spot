import categories from "@/config/categories.json";

export interface Category {
  id: string;
  label: string;
  emoji: string;
  color: string;
  skillSet: string;
  defaultCapacity: number;
  minPlayers: number;
  maxPlayers: number;
  defaultDurationMins: number;
  venueRequired: boolean;
}

/** Every kind of plan. Safe to import in the browser. */
export const DEFAULT_CATEGORIES: Category[] = categories;
