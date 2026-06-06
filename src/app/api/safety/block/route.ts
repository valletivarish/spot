import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { portraitFor } from "@/lib/photos";

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const ids = (me.blockedIds ?? []).map((x) => String(x));
  if (ids.length === 0) return NextResponse.json({ blocked: [] });
  const d = await getDb();
  const users = await d.collection("users").find({ _id: { $in: ids.map((i) => new ObjectId(i)) } }).toArray();
  return NextResponse.json({
    blocked: users.map((u) => ({
      id: String(u._id),
      name: u.name as string,
      photo: portraitFor(u.avatarSeed ?? String(u._id), u.gender as string),
    })),
  });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { targetId, action } = await req.json().catch(() => ({}));
  if (!targetId || !ObjectId.isValid(targetId)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const op = action === "unblock" ? { $pull: { blockedIds: targetId } } : { $addToSet: { blockedIds: targetId } };
  await d.collection("users").updateOne({ _id: new ObjectId(String(me._id)) }, op as never);
  return NextResponse.json({ ok: true, blocked: action !== "unblock" });
}
