import { NextResponse } from "next/server";
import { postsFor, viewerOf } from "@/lib/audience";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { FACE_FIELDS, photoOf } from "@/lib/photos";
import { notify } from "@/lib/notify";

// Comments on a Friends post. The post keeps a commentCount so the feed never counts rows.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const v = await viewerOf(d, me);
  if (!(await d.collection("posts").findOne({ $and: [{ _id: new ObjectId(id) }, postsFor(v)] }, { projection: { _id: 1 } }))) return NextResponse.json({ error: "not found" }, { status: 404 });
  const hidden = v.ties.hidden;
  const rows = (await d.collection("comments").find({ postId: id }).sort({ createdAt: 1 }).limit(100).toArray()).filter((c) => !hidden.has(String(c.authorId)));
  const ids = [...new Set(rows.map((c) => String(c.authorId)))].filter((x) => ObjectId.isValid(x));
  const users = await d.collection("users").find({ _id: { $in: ids.map((x) => new ObjectId(x)) } }, { projection: { ...FACE_FIELDS } }).toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  return NextResponse.json({
    comments: rows.map((c) => {
      const u = byId.get(String(c.authorId));
      return {
        id: String(c._id),
        text: c.text as string,
        createdAt: c.createdAt,
        author: { id: String(c.authorId), name: (u?.name as string) ?? "Someone", photo: photoOf(u) },
      };
    }),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const { text } = await req.json().catch(() => ({}));
  const clean = String(text ?? "").trim().slice(0, 300);
  if (!clean) return NextResponse.json({ error: "empty" }, { status: 400 });
  const d = await getDb();
  const myId = String(me._id);
  const post = await d.collection("posts").findOne({ $and: [{ _id: new ObjectId(id) }, postsFor(await viewerOf(d, me))] }, { projection: { authorId: 1 } });
  if (!post) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (await d.collection("comments").findOne({ authorId: myId, postId: id, createdAt: { $gte: new Date(Date.now() - 3000) } }, { projection: { _id: 1 } }))
    return NextResponse.json({ error: "slow down" }, { status: 429 });

  const now = new Date();
  const r = await d.collection("comments").insertOne({ postId: id, authorId: myId, text: clean, createdAt: now });
  await d.collection("posts").updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });
  if (post.authorId) await notify(String(post.authorId), "comment", `${me.name} commented: ${clean.slice(0, 60)}`, `/meet?post=${id}&c=1`, me._id);
  return NextResponse.json({
    id: String(r.insertedId),
    text: clean,
    createdAt: now,
    author: { id: myId, name: me.name ?? "You", photo: photoOf(me) },
  });
}
