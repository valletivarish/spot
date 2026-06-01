import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import type { Activity } from "@/lib/types";

// Host toolkit: one-tap "repeat next week" — clone this Spot +7 days.
export async function POST(_req: Request, ctx: RouteContext<"/api/activities/[id]/duplicate">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const cols = await db();
  const a = await cols.activities.findOne({ _id: new ObjectId(id) });
  if (!a) return fail("Not found", 404);
  if (a.organizerId.toString() !== user._id!.toString()) return fail("Host only", 403);

  const next: Activity = {
    title: a.title, description: a.description, category: a.category, organizerId: a.organizerId,
    venueId: a.venueId, venueName: a.venueName, neighborhood: a.neighborhood, city: a.city, location: a.location,
    startAt: new Date(new Date(a.startAt).getTime() + 7 * 86400e3),
    durationMins: a.durationMins, capacity: a.capacity, skillLevel: a.skillLevel, womenOnly: a.womenOnly,
    access: a.access, recurrence: a.recurrence, groupId: a.groupId,
    rsvps: [{ userId: a.organizerId, status: "in", at: new Date() }],
    coverSeed: a.coverSeed, status: "active", createdAt: new Date(),
  };
  const r = await cols.activities.insertOne(next);
  await cols.users.updateOne({ _id: user._id }, { $inc: { organized: 1 } });
  return json({ id: r.insertedId.toString() }, { status: 201 });
}
