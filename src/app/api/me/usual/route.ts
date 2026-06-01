import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { activityDTO, userMapFor, metSetFor } from "@/lib/enrich";

// "Your usual is filling up" — upcoming activities from groups you belong to.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const cols = await db();

  const groups = await cols.groups.find({ "members.userId": user._id }).project({ _id: 1 }).toArray();
  const gids = groups.map((g) => g._id);
  if (!gids.length) return json({ activities: [] });

  const acts = await cols.activities
    .find({ groupId: { $in: gids }, status: "active", startAt: { $gte: new Date() } })
    .sort({ startAt: 1 }).limit(3).toArray();

  const um = await userMapFor([...acts.flatMap((a) => a.rsvps?.map((r) => r.userId) ?? []), ...acts.map((a) => a.organizerId)]);
  const metSet = await metSetFor(user);
  return json({ activities: acts.map((a) => activityDTO(a, um, user, metSet)) });
}
