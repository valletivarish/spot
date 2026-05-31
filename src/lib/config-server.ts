import "server-only";
import { db } from "./collections";
import { DEFAULTS, type ConfigNamespace } from "./config";

/**
 * Server-only: read live config from DB, falling back to JSON defaults.
 * The founder console writes overrides into the `config` collection; every
 * server surface reads through here so a JSON edit takes effect app-wide
 * with no code change (config-driven architecture, §B3.5).
 */
export async function getConfig<T = unknown>(ns: ConfigNamespace): Promise<T> {
  try {
    const cols = await db();
    const doc = await cols.config.findOne(
      { namespace: ns },
      { sort: { version: -1 } }
    );
    if (doc?.data !== undefined && doc.data !== null) return doc.data as T;
  } catch {
    // DB unavailable — fall back to JSON defaults.
  }
  return DEFAULTS[ns] as T;
}
