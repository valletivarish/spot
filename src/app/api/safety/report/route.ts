import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

const REASONS = ["spam", "harassment", "fake profile", "inappropriate", "other"];

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { targetId, reason } = await req.json().catch(() => ({}));
  if (!targetId || !ObjectId.isValid(String(targetId)) || String(targetId) === String(me._id)) return NextResponse.json({ error: "targetId required" }, { status: 400 });
  const d = await getDb();
  if (!(await d.collection("users").findOne({ _id: new ObjectId(String(targetId)) }, { projection: { _id: 1 } }))) return NextResponse.json({ error: "not found" }, { status: 404 });
  // once is enough: a repeat within a day doesn't add another row
  const recent = await d.collection("reports").findOne({ fromId: String(me._id), targetId: String(targetId), createdAt: { $gte: new Date(Date.now() - 864e5) } }, { projection: { _id: 1 } });
  if (recent) return NextResponse.json({ ok: true });
  await d.collection("reports").insertOne({
    fromId: String(me._id),
    targetId: String(targetId),
    reason: REASONS.includes(reason) ? reason : "other",
    status: "open",
    createdAt: new Date(),
  });
  return NextResponse.json({ ok: true });
}
