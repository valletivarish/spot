import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";

export async function POST(_req: Request, ctx: RouteContext<"/api/posts/[id]/like">) {
  const viewer = await getCurrentUser();
  if (!viewer) return fail("Sign in", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const cols = await db();
  const post = await cols.posts.findOne({ _id: new ObjectId(id) });
  if (!post) return fail("Not found", 404);
  const liked = (post.likes ?? []).some((l) => l.toString() === viewer._id!.toString());
  await cols.posts.updateOne(
    { _id: post._id },
    liked ? { $pull: { likes: viewer._id! } } : { $addToSet: { likes: viewer._id! } }
  );
  return json({ liked: !liked, likeCount: (post.likes?.length ?? 0) + (liked ? -1 : 1) });
}
