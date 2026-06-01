import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { activityDTO, userMapFor, metSetFor } from "@/lib/enrich";

export async function GET(_req: Request, ctx: RouteContext<"/api/activities/[id]">) {
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const cols = await db();
  const a = await cols.activities.findOne({ _id: new ObjectId(id) });
  if (!a) return fail("Not found", 404);
  const viewer = await getCurrentUser();
  const um = await userMapFor([...(a.rsvps?.map((r) => r.userId) ?? []), a.organizerId]);
  const metSet = await metSetFor(viewer);
  return json({ activity: activityDTO(a, um, viewer, metSet) });
}
