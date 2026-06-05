import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/collections";
import { json, fail } from "@/lib/api";

// The viewer's own dating preferences (bio, age, who they're seeking).
export async function GET() {
  const me = await getCurrentUser();
  if (!me) return fail("Sign in", 401);
  return json({ datingBio: me.datingBio ?? "", age: me.age ?? null, seeking: me.seeking ?? "everyone" });
}

export async function PATCH(req: Request) {
  const me = await getCurrentUser();
  if (!me) return fail("Sign in", 401);
  const b = await req.json().catch(() => ({}));
  const set: Record<string, unknown> = {};
  if (typeof b.datingBio === "string") set.datingBio = b.datingBio.slice(0, 300);
  if (b.age === null) set.age = undefined;
  else if (typeof b.age === "number" && b.age >= 18 && b.age <= 99) set.age = Math.floor(b.age);
  if (["women", "men", "everyone"].includes(b.seeking)) set.seeking = b.seeking;
  const cols = await db();
  if (Object.keys(set).length) await cols.users.updateOne({ _id: me._id! }, { $set: set });
  return json({ ok: true });
}
