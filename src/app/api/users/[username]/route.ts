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

  // Wave/connection state between viewer and this user (drives the Wave button).
  let wave: "none" | "sent" | "received" | "connected" = "none";
  let dmChatId: string | undefined;
  if (viewer && viewer._id!.toString() !== user._id!.toString()) {
    const dm = await cols.chats.findOne({ kind: "dm", memberIds: { $all: [viewer._id!, user._id!], $size: 2 } });
    if (dm) { wave = "connected"; dmChatId = dm._id!.toString(); }
    else if (await cols.waves.findOne({ fromId: viewer._id!, toId: user._id!, status: "pending" })) wave = "sent";
    else if (await cols.waves.findOne({ fromId: user._id!, toId: viewer._id!, status: "pending" })) wave = "received";
  }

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
    wave, dmChatId,
    activities: activities.map((a) => activityDTO(a, um, viewer)),
    groups: groups.map((g) => groupDTO(g, um, viewer?._id?.toString())),
  });
}
