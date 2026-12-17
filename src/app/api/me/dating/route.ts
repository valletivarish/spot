import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

/**
 * Dating on or off for your account. Off hides the Dating side of the app for you and
 * takes your card out of everyone's Discover; your matches and chats are kept.
 */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { off } = (await req.json().catch(() => ({}))) as { off?: unknown };
  if (typeof off !== "boolean") return NextResponse.json({ error: "Say on or off" }, { status: 400 });
  const d = await getDb();
  await d.collection("users").updateOne(
    { _id: new ObjectId(String(me._id)) },
    { $set: { datingOff: off, ...(off ? { mode: "meet" } : {}) } },
  );
  return NextResponse.json({ datingOff: off });
}
