import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { portraitFor } from "@/lib/photos";
import { coverFor } from "@/lib/covers";

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const docs = await d.collection("recaps").find(me.city ? { city: me.city } : {}).sort({ createdAt: -1 }).limit(12).toArray();
  const authorIds = [...new Set(docs.map((r) => String(r.authorId)))];
  const users = await d.collection("users").find({ _id: { $in: authorIds.map((a) => new ObjectId(a)) } }).toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const actIds = docs.map((r) => r.activityId).filter(Boolean);
  const acts = await d.collection("activities").find({ _id: { $in: actIds } }, { projection: { category: 1 } }).toArray();
  const actCat = new Map(acts.map((a) => [String(a._id), String(a.category ?? "")]));

  const recaps = docs.map((r) => {
    const a = byId.get(String(r.authorId));
    const seed = r.photoSeed ?? String(r._id);
    return {
      id: String(r._id),
      caption: r.caption ?? "",
      neighborhood: r.neighborhood ?? "",
      photo: coverFor(actCat.get(String(r.activityId)) ?? "", seed, 600),
      likes: ((r.likes as string[]) ?? []).length,
      author: { name: a?.name ?? "Someone", photo: portraitFor(a?.avatarSeed ?? String(r.authorId), a?.gender as string) },
    };
  });

  return NextResponse.json({ recaps });
}
