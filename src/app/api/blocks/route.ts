import { ObjectId } from "mongodb";
import { requireUser } from "@/lib/api";
import { db } from "@/lib/collections";
import { json, isResponse } from "@/lib/api";

export async function POST(req: Request) {
  const user = await requireUser();
  if (isResponse(user)) return user;

  const { blockedId } = await req.json().catch(() => ({}));

  if (!blockedId) {
    return json({ error: "Missing blockedId" }, { status: 400 });
  }

  const cols = await db();
  const block = {
    userId: user._id!,
    blockedId: new ObjectId(blockedId),
    createdAt: new Date(),
  };

  await cols.blocks.insertOne(block);

  return json({ ok: true });
}
