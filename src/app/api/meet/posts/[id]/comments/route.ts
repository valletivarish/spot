import { NextResponse } from "next/server";
import { postsFor, viewerOf } from "@/lib/audience";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { allow, tooMany } from "@/lib/rateLimit";
import { escapeRegex } from "@/lib/search";
import { cleanId } from "@/lib/ids";
import { FACE_FIELDS, photoOf } from "@/lib/photos";
import { notify } from "@/lib/notify";

// Comments on a Friends post. The post keeps a commentCount so the feed never counts rows.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const v = await viewerOf(d, me);
  const post = await d.collection("posts").findOne({ $and: [{ _id: new ObjectId(id) }, postsFor(v)] }, { projection: { authorId: 1 } });
  if (!post) return NextResponse.json({ error: "not found" }, { status: 404 });
  const hidden = v.ties.hidden;
  const myId = String(me._id);
  const mine = String(post.authorId) === myId; // the post's author can take any comment off their post
  const rows = (await d.collection("comments").find({ postId: id }).sort({ createdAt: -1 }).limit(100).toArray()).reverse().filter((c) => !hidden.has(String(c.authorId)));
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
        canDelete: mine || String(c.authorId) === myId,
        author: { id: String(c.authorId), name: (u?.name as string) ?? "Someone", photo: photoOf(u) },
      };
    }),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const { text } = await req.json().catch(() => ({}));
  const clean = String(text ?? "").trim().slice(0, 300);
  if (!clean) return NextResponse.json({ error: "empty" }, { status: 400 });
  const d = await getDb();
  const myId = String(me._id);
  const post = await d.collection("posts").findOne({ $and: [{ _id: new ObjectId(id) }, postsFor(await viewerOf(d, me))] }, { projection: { authorId: 1 } });
  if (!post) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (await d.collection("comments").findOne({ authorId: myId, postId: id, createdAt: { $gte: new Date(Date.now() - 3000) } }, { projection: { _id: 1 } }))
    return NextResponse.json({ error: "One sec, then send again" }, { status: 429 });
  if (!(await allow(d, `comment:${myId}`, 200, 3600))) return tooMany("That's a lot of comments. Try again in a while.");

  const now = new Date();
  const r = await d.collection("comments").insertOne({ postId: id, authorId: myId, text: clean, createdAt: now });
  await d.collection("posts").updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });
  if (post.authorId) await notify(String(post.authorId), "comment", `${me.name} commented: ${clean.slice(0, 60)}`, `/meet?post=${id}&c=1`, me._id);
  return NextResponse.json({
    id: String(r.insertedId),
    text: clean,
    createdAt: now,
    canDelete: true,
    author: { id: myId, name: me.name ?? "You", photo: photoOf(me) },
  });
}

/** ?commentId=: the comment's author or the post's author takes it off. Returns the comment count now. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  const commentId = cleanId(new URL(req.url).searchParams.get("commentId"));
  if (!id || !commentId) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const myId = String(me._id);
  const post = await d.collection("posts").findOne({ $and: [{ _id: new ObjectId(id) }, postsFor(await viewerOf(d, me))] }, { projection: { authorId: 1, commentCount: 1 } });
  if (!post) return NextResponse.json({ error: "not found" }, { status: 404 });
  const comment = await d.collection("comments").findOne({ _id: new ObjectId(commentId), postId: id }, { projection: { authorId: 1, text: 1 } });
  if (!comment) return NextResponse.json({ ok: true, comments: Math.max(0, Number(post.commentCount) || 0) }); // already gone
  if (String(comment.authorId) !== myId && String(post.authorId) !== myId) return NextResponse.json({ error: "You can't delete this comment" }, { status: 403 });
  // only the request that really removed it lowers the count
  const gone = await d.collection("comments").deleteOne({ _id: comment._id });
  // the post author's "X commented: ..." line quotes the comment, so it goes with it
  if (gone.deletedCount && comment.authorId)
    await d.collection("notifications").deleteMany({ kind: "comment", href: `/meet?post=${id}&c=1`, actorId: new ObjectId(String(comment.authorId)), text: { $regex: `: ${escapeRegex(String(comment.text ?? "").slice(0, 60))}$` } });
  const after = gone.deletedCount
    ? await d.collection("posts").findOneAndUpdate({ _id: post._id }, [{ $set: { commentCount: { $max: [0, { $subtract: [{ $ifNull: ["$commentCount", 0] }, 1] }] } } }], { returnDocument: "after", projection: { commentCount: 1 } })
    : post;
  return NextResponse.json({ ok: true, comments: Math.max(0, Number(after?.commentCount) || 0) });
}
