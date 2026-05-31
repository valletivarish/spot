import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { groupDTO, activityDTO, userMapFor } from "@/lib/enrich";

export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/groups/[slug]">
) {
  const { slug } = await ctx.params;
  const cols = await db();
  const viewer = await getCurrentUser();

  // Find group by slug
  const group = await cols.groups.findOne({ slug });
  if (!group) return fail("Not found", 404);

  // Build user map for group members
  const memberIds = (group.members ?? []).map((m) => m.userId);
  const memberMap = await userMapFor(memberIds);

  // Fetch upcoming activities for this group
  const activities = await cols.activities
    .find({
      groupId: group._id,
      startAt: { $gte: new Date() },
      status: "active",
    })
    .sort({ startAt: 1 })
    .limit(10)
    .toArray();

  // Build user map for activities (organizers + rsvp users)
  const activityUserIds = [
    ...activities.flatMap((a) => a.rsvps?.map((r) => r.userId) ?? []),
    ...activities.map((a) => a.organizerId),
  ];
  const activityUserMap = await userMapFor(activityUserIds);

  // Merge user maps
  const combinedUserMap = new Map([...memberMap, ...activityUserMap]);

  return json({
    group: groupDTO(group, memberMap, viewer?._id?.toString(), true),
    activities: activities.map((a) =>
      activityDTO(a, combinedUserMap, viewer)
    ),
  });
}
