import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/collections";
import { json, fail } from "@/lib/api";

// Pass on someone in dating discover, so they drop out of your stack.
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return fail("Sign in", 401);
  const { userId } = await req.json().catch(() => ({}));
  if (!userId || !ObjectId.isValid(userId)) return fail("Who?");
  const cols = await db();
  await cols.users.updateOne({ _id: me._id! }, { $addToSet: { passedIds: new ObjectId(userId) } });
  return json({ ok: true });
}
