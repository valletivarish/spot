import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

const REASONS = ["spam", "harassment", "fake profile", "inappropriate", "other"];

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { targetId, reason } = await req.json().catch(() => ({}));
  if (!targetId) return NextResponse.json({ error: "targetId required" }, { status: 400 });
  const d = await getDb();
  await d.collection("reports").insertOne({
    fromId: String(me._id),
    targetId: String(targetId),
    reason: REASONS.includes(reason) ? reason : "other",
    status: "open",
    createdAt: new Date(),
  });
  return NextResponse.json({ ok: true });
}
