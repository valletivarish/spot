import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) ?? {};
  const mode = body?.mode;
  if (mode !== "meet" && mode !== "dating") {
    return NextResponse.json({ error: "bad mode" }, { status: 400 });
  }
  const d = await getDb();
  await d.collection("users").updateOne({ _id: new ObjectId(String(user._id)) }, { $set: { mode } });
  return NextResponse.json({ ok: true, mode });
}
