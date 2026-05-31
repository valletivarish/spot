import { ObjectId } from "mongodb";

/**
 * Recursively convert a Mongo document into a JSON-safe shape for API
 * responses and client components:
 *  - `_id` ObjectId  -> `id` string
 *  - any ObjectId    -> string
 *  - Date            -> ISO string
 */
export function serialize<T = unknown>(input: unknown): T {
  return walk(input) as T;
}

function walk(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (value instanceof ObjectId) return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(walk);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === "_id") out.id = walk(v);
      else out[k] = walk(v);
    }
    return out;
  }
  return value;
}
