import { DEFAULT_CATEGORIES } from "./config";

const LABELS = new Map(DEFAULT_CATEGORIES.map((c) => [c.id, c.label]));
export const CATEGORY_IDS = [...LABELS.keys()];

/** "box-cricket" as words. Takes anything: a few old rows hold a category that isn't text, and one of those must not break a whole list. */
export const pretty = (id: unknown): string => (typeof id === "string" && id ? (LABELS.get(id) ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase())) : "Other");
