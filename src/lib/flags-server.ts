import { db } from "./collections";
import { FLAG_DEFS, resolveFlag, type FlagContext } from "./flags";
import type { User } from "./types";

/** Resolve every flag for a context, merging DB overrides over code defaults. */
export async function loadFlags(ctx: FlagContext): Promise<Record<string, boolean>> {
  const out: Record<string, boolean> = {};
  try {
    const cols = await db();
    const docs = await cols.flags.find({}).toArray();
    const byKey = new Map(docs.map((d) => [d.key, d]));
    for (const def of FLAG_DEFS) {
      const doc = byKey.get(def.key);
      out[def.key] = resolveFlag(
        {
          key: def.key,
          defaultEnabled: doc?.defaultEnabled ?? def.defaultEnabled,
          rules: doc?.rules ?? [],
        },
        ctx
      );
    }
  } catch {
    for (const def of FLAG_DEFS) out[def.key] = def.defaultEnabled;
  }
  return out;
}

export function flagContextFromUser(user: User | null): FlagContext {
  return {
    userId: user?._id?.toString(),
    city: user?.city,
    neighborhood: user?.neighborhood,
    cohorts: [...(user?.cohorts ?? []), ...(user?.roles ?? [])],
  };
}
