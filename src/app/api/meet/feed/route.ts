import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { portraitFor } from "@/lib/photos";

function ago(d?: Date | string) {
  if (!d) return "now";
  const t = new Date(d).getTime();
  const mins = Math.floor((Date.now() - t) / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const myId = String(me._id);
  const d = await getDb();

  const posts = await d.collection("posts").find({}).sort({ createdAt: -1 }).limit(40).toArray();
  const authorIds = [...new Set(posts.map((p) => String(p.authorId)))];
  const users = await d.collection("users").find({ _id: { $in: authorIds.map((a) => new ObjectId(a)) } }).toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  const postIds = posts.map((p) => String(p._id));
  const comments = await d.collection("comments").find({ postId: { $in: postIds } }).toArray();
  const commentCount = new Map<string, number>();
  for (const c of comments) commentCount.set(String(c.postId), (commentCount.get(String(c.postId)) ?? 0) + 1);

  const feed = posts.map((p) => {
    const a = byId.get(String(p.authorId));
    const likes = (p.likes as string[]) ?? [];
    return {
      id: String(p._id),
      kind: (p.kind as string) ?? "text",
      text: (p.text as string) ?? "",
      photoSeed: (p.photoSeed as string) ?? null,
      image: (p.image as string) ?? null,
      neighborhood: (p.neighborhood as string) ?? "",
      author: {
        id: String(p.authorId),
        name: a?.name ?? "Someone",
        photo: portraitFor(a?.avatarSeed ?? String(p.authorId), a?.gender as string),
      },
      likeCount: likes.length,
      likedByMe: likes.includes(myId),
      commentCount: commentCount.get(String(p._id)) ?? 0,
      ago: ago(p.createdAt as Date),
    };
  });

  return NextResponse.json({ feed });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const text = String(body.text ?? "").trim();
  const image = typeof body.image === "string" && body.image.startsWith("data:image") ? body.image.slice(0, 3_000_000) : "";
  if (!text && !image) return NextResponse.json({ error: "empty" }, { status: 400 });
  const d = await getDb();
  const doc = {
    authorId: String(me._id),
    kind: image ? "image" : "text",
    text: text.slice(0, 600),
    image,
    neighborhood: me.neighborhood ?? "",
    city: me.city ?? "",
    likes: [] as string[],
    createdAt: new Date(),
  };
  const r = await d.collection("posts").insertOne(doc);
  return NextResponse.json({ id: String(r.insertedId) });
}
