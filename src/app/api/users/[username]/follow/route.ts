import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/collections";
import { json, fail } from "@/lib/api";
import type { Id } from "@/lib/types";

// Toggle following a user. POST = follow if not following, unfollow if already.
export async function POST(_req: Request, ctx: { params: Promise<{ username: string }> }) {
  const { username } = await ctx.params;
  const viewer = await getCurrentUser();
  if (!viewer) return fail("Sign in to follow", 401);

  const cols = await db();
  const target = await cols.users.findOne({ username });
  if (!target) return fail("User not found", 404);
  if (target._id!.toString() === viewer._id!.toString()) return fail("You can't follow yourself");

  const already = (viewer.following ?? []).some((id) => id.toString() === target._id!.toString());

  if (already) {
    await cols.users.updateOne({ _id: viewer._id }, { $pull: { following: target._id } } as object);
  } else {
    await cols.users.updateOne({ _id: viewer._id }, { $addToSet: { following: target._id } } as object);
    await cols.notifications.insertOne({
      userId: target._id as Id,
      kind: "follow",
      text: `${viewer.name} started following you`,
      href: `/u/${viewer.username}`,
      read: false,
      createdAt: new Date(),
    });
  }

  const followers = await cols.users.countDocuments({ following: target._id });
  return json({ following: !already, followers });
}
