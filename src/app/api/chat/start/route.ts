import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { hiddenFor } from "@/lib/dating";

// Open (or create) a conversation with someone. A pair can have a dating thread
// and a friends thread independently, so the key is members + kind.
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { targetId, kind } = await req.json().catch(() => ({}));
  if (!targetId || (kind !== "dating" && kind !== "friends")) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const d = await getDb();
  if ((await hiddenFor(d, me)).has(String(targetId))) return NextResponse.json({ error: "blocked" }, { status: 403 });
  const members = [String(me._id), String(targetId)].sort();
  const now = new Date();
  await d.collection("convos").updateOne(
    { members, kind },
    { $setOnInsert: { members, kind, createdAt: now, lastMessageAt: now, lastText: "" } },
    { upsert: true }
  );
  const convo = await d.collection("convos").findOne({ members, kind });
  return NextResponse.json({ convoId: String(convo!._id) });
}
