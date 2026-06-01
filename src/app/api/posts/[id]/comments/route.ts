import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { userMapFor, userDTO } from "@/lib/enrich";
import type { Comment } from "@/lib/types";

export async function GET(_req: Request, ctx: RouteContext<"/api/posts/[id]/comments">) {
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const cols = await db();
  const docs = await cols.comments.find({ postId: new ObjectId(id) }).sort({ createdAt: 1 }).limit(200).toArray();
  const um = await userMapFor(docs.map((c) => c.authorId));
  return json({
    comments: docs.map((c) => ({
      id: c._id!.toString(),
      text: c.text,
      createdAt: c.createdAt,
      author: (() => { const u = um.get(c.authorId.toString()); return u ? userDTO(u) : null; })(),
    })),
  });
}

export async function POST(req: Request, ctx: RouteContext<"/api/posts/[id]/comments">) {
  const viewer = await getCurrentUser();
  if (!viewer) return fail("Sign in to comment", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const b = await req.json().catch(() => ({}));
  const text = String(b.text ?? "").trim();
  if (!text) return fail("Write a comment first");
  if (text.length > 600) return fail("Keep it under 600 characters");

  const cols = await db();
  const post = await cols.posts.findOne({ _id: new ObjectId(id) });
  if (!post) return fail("Not found", 404);

  const comment: Comment = { postId: post._id!, authorId: viewer._id!, text, createdAt: new Date() };
  const r = await cols.comments.insertOne(comment);
  await cols.posts.updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });

  // notify the author (not on self-comments)
  if (post.authorId.toString() !== viewer._id!.toString()) {
    await cols.notifications.insertOne({
      userId: post.authorId,
      kind: "comment",
      text: `${viewer.name} commented on your post`,
      href: "/",
      read: false,
      createdAt: new Date(),
    });
  }

  return json(
    {
      comment: { id: r.insertedId.toString(), text, createdAt: comment.createdAt, author: userDTO(viewer) },
      commentCount: (post.commentCount ?? 0) + 1,
    },
    { status: 201 }
  );
}
