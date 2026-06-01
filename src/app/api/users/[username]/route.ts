import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/collections";
import { userDTO, activityDTO, groupDTO, userMapFor } from "@/lib/enrich";
import { json, fail } from "@/lib/api";

export async function GET(req: Request, ctx: { params: Promise<{ username: string }> }) {
  const { username } = await ctx.params;
  const cols = await db();

  const user = await cols.users.findOne({ username });
  if (!user) return fail("User not found", 404);

  const viewer = await getCurrentUser();
  const followers = await cols.users.countDocuments({ following: user._id });

  // Fetch user's upcoming organized activities
  const activities = await cols.activities
    .find({
      organizerId: user._id,
      startAt: { $gte: new Date() },
      status: "active",
    })
    .sort({ startAt: 1 })
    .limit(10)
    .toArray();

  // Fetch groups the user is a member of
  const groups = await cols.groups
    .find({
      "members.userId": user._id,
    })
    .limit(10)
    .toArray();

  // Build user map for enrichment
  const userIds = [
    user._id,
    ...activities.map((a) => a.organizerId),
    ...(groups.flatMap((g) => g.members?.map((m) => m.userId) || []) || []),
    viewer?._id,
  ];
  const um = await userMapFor(userIds);

  return json({
    user: userDTO(user, viewer, followers),
    activities: activities.map((a) => activityDTO(a, um, viewer)),
    groups: groups.map((g) => groupDTO(g, um, viewer?._id?.toString())),
  });
}
