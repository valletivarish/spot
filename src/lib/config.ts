import { z } from "zod";
import categories from "@/config/categories.json";
import skillLevels from "@/config/skillLevels.json";
import filters from "@/config/filters.json";
import nav from "@/config/nav.json";
import copy from "@/config/copy.json";

// ----- Types -------------------------------------------------------------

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
export interface SkillLevel {
  id: string;
  label: string;
  hint?: string;
}

export type ConfigNamespace =
  | "categories"
  | "skillLevels"
  | "filters"
  | "nav"
  | "copy";

// ----- Defaults (from JSON files) ---------------------------------------

export const DEFAULTS: Record<ConfigNamespace, unknown> = {
  categories,
  skillLevels,
  filters,
  nav,
  copy,
};

// ----- Zod validation per namespace (loose, structural) -----------------

const categorySchema = z.object({
  id: z.string(),
  label: z.string(),
  emoji: z.string(),
  color: z.string(),
  skillSet: z.string(),
  defaultCapacity: z.number(),
  minPlayers: z.number(),
  maxPlayers: z.number(),
  defaultDurationMins: z.number(),
  venueRequired: z.boolean(),
});

export const CONFIG_SCHEMAS: Record<ConfigNamespace, z.ZodTypeAny> = {
  categories: z.array(categorySchema),
  skillLevels: z.record(
    z.string(),
    z.array(z.object({ id: z.string(), label: z.string(), hint: z.string().optional() }))
  ),
  filters: z.object({}).passthrough(),
  nav: z.object({}).passthrough(),
  copy: z.object({}).passthrough(),
};

// NOTE: This module is client-safe (no DB imports). The DB-backed live config
// reader lives in ./config-server.ts (getConfig) to keep the MongoDB driver
// out of client bundles.

export function getDefault<T = unknown>(ns: ConfigNamespace): T {
  return DEFAULTS[ns] as T;
}

// Convenience typed defaults (safe to import on the client)
export const DEFAULT_CATEGORIES = categories as Category[];
export const DEFAULT_SKILL_LEVELS = skillLevels as Record<string, SkillLevel[]>;
export const COPY = copy as typeof copy;
export const NAV = nav as typeof nav;
export const FILTERS = filters as typeof filters;

export function categoryById(
  list: Category[],
  id: string
): Category | undefined {
  return list.find((c) => c.id === id);
}
