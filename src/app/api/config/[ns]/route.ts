import { getConfig } from "@/lib/config-server";
import { json, fail } from "@/lib/api";
import type { ConfigNamespace } from "@/lib/config";

const VALID = ["categories", "skillLevels", "filters", "nav", "copy"];

export async function GET(_req: Request, ctx: RouteContext<"/api/config/[ns]">) {
  const { ns } = await ctx.params;
  if (!VALID.includes(ns)) return fail("Unknown config namespace", 404);
  const data = await getConfig(ns as ConfigNamespace);
  return json({ namespace: ns, data });
}
