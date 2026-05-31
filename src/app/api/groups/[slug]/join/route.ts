import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";

export async function POST(
  _req: Request,
  ctx: RouteContext<"/api/groups/[slug]/join">
) {
  const { slug } = await ctx.params;
  const viewer = await getCurrentUser();
  if (!viewer) return fail("Sign in", 401);

  const cols = await db();
  const group = await cols.groups.findOne({ slug });
  if (!group) return fail("Not found", 404);

  // Check if user is already a member
  const isMember = (group.members ?? []).some(
    (m) => m.userId.toString() === viewer._id!.toString()
  );

  if (isMember) {
    // Remove from group
    await cols.groups.updateOne(
      { _id: group._id },
      { $pull: { members: { userId: viewer._id! } } }
    );
    return json({ joined: false });
  } else {
    // Add to group
    await cols.groups.updateOne(
      { _id: group._id },
      {
        $push: {
          members: {
            userId: viewer._id!,
            role: "member" as const,
            joinedAt: new Date(),
            attendance: 0,
          },
        },
      }
    );
    return json({ joined: true });
  }
}
