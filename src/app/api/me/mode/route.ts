import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/collections";
import { json, fail } from "@/lib/api";

// Switch the user between the Friends/Meet interface and the Dating interface.
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return fail("Sign in", 401);
  const { mode } = await req.json().catch(() => ({}));
  if (mode !== "meet" && mode !== "dating") return fail("Unknown mode");
  const cols = await db();
  await cols.users.updateOne({ _id: me._id! }, { $set: { mode } });
  return json({ ok: true, mode });
}
