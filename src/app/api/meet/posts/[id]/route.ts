import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { postsFor, viewerOf } from "@/lib/audience";
import { feedItem, feedProject, peopleOf } from "@/lib/feedPost";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";

/** One post, in the shape of an item in GET /api/meet/feed. Not for you, or not there: 404. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "not found" }, { status: 404 });
  const d = await getDb();
  const myId = String(me._id);
  const v = await viewerOf(d, me);
  const [p] = await d
    .collection("posts")
    .aggregate([{ $match: { $and: [{ _id: new ObjectId(id) }, postsFor(v)] } }, { $limit: 1 }, { $project: feedProject(myId) }])
    .toArray();
  if (!p) return NextResponse.json({ error: "not found" }, { status: 404 });
  const person = await peopleOf(d, [String(p.authorId), ...(p.someLikers as string[])]);
  return NextResponse.json({ post: feedItem(p, myId, person, v.ties.hidden) });
}

/** The author takes a post (or story) down, with its comments and the notifications about it. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "not found" }, { status: 404 });
  const d = await getDb();
  const myId = String(me._id);
  const post = await d.collection("posts").findOne({ _id: new ObjectId(id) }, { projection: { authorId: 1 } });
  if (!post) return NextResponse.json({ ok: true }); // already gone
  if (String(post.authorId) !== myId) return NextResponse.json({ error: "Only the author can delete this" }, { status: 403 });
  // the post goes last, so a failure part way can be retried by deleting again
  await d.collection("comments").deleteMany({ postId: id });
  await d.collection("notifications").deleteMany({ href: { $regex: `^/meet\\?post=${id}(&|$)` } });
  await d.collection("posts").deleteOne({ _id: post._id });
  return NextResponse.json({ ok: true });
}
