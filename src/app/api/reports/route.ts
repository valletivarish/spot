import { ObjectId } from "mongodb";
import { requireUser } from "@/lib/api";
import { db } from "@/lib/collections";
import { json, isResponse } from "@/lib/api";

export async function POST(req: Request) {
  const user = await requireUser();
  if (isResponse(user)) return user;

  const { targetType, targetId, reason, note } = await req.json().catch(() => ({}));

  if (!targetType || !targetId || !reason) {
    return json({ error: "Missing required fields" }, { status: 400 });
  }

  const cols = await db();
  const report = {
    reporterId: user._id!,
    targetType,
    targetId: new ObjectId(targetId),
    reason,
    note: note || undefined,
    status: "open" as const,
    createdAt: new Date(),
  };

  await cols.reports.insertOne(report);

  return json({ ok: true });
}
