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

/**
 * Server-side: read live config from DB, falling back to JSON defaults.
 * Avoids importing the DB layer on the client (keeps this module isomorphic
 * for the default path — client imports DEFAULTS directly).
 */
export async function getConfig<T = unknown>(ns: ConfigNamespace): Promise<T> {
  try {
    const { db } = await import("./collections");
    const cols = await db();
    const doc = await cols.config.findOne({ namespace: ns }, { sort: { version: -1 } });
    if (doc?.data !== undefined && doc.data !== null) return doc.data as T;
  } catch {
    // DB unavailable — fall back to defaults below.
  }
  return DEFAULTS[ns] as T;
}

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
