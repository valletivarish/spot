import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { activityDTO, userMapFor } from "@/lib/enrich";
import type { Rsvp } from "@/lib/types";

export async function POST(req: Request, ctx: RouteContext<"/api/activities/[id]/rsvp">) {
  const viewer = await getCurrentUser();
  if (!viewer) return fail("Sign in to RSVP", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const body = await req.json().catch(() => ({ status: "in" }));
  const status = body.status ?? "in";
  const plusOnes = Math.max(0, Math.min(Number(body.plusOnes) || 0, 10)); // bring-a-friend

  const cols = await db();
  const a = await cols.activities.findOne({ _id: new ObjectId(id) });
  if (!a) return fail("Not found", 404);

  const uid = viewer._id!.toString();
  const rsvps: Rsvp[] = (a.rsvps ?? []).filter((r) => r.userId.toString() !== uid);
  const goingNow = rsvps.filter((r) => r.status === "in").reduce((n, r) => n + 1 + (r.plusOnes ?? 0), 0);

  if (status === "out") {
    // leaving — promote the first waitlisted person if a spot opened
    const wl = rsvps.find((r) => r.status === "waitlist");
    if (wl && goingNow - 1 < a.capacity) wl.status = "in";
  } else {
    const party = 1 + plusOnes;
    const full = goingNow + party > a.capacity;
    rsvps.push({ userId: viewer._id!, status: full ? "waitlist" : "in", at: new Date(), plusOnes });
  }

  await cols.activities.updateOne({ _id: a._id }, { $set: { rsvps } });
  const fresh = { ...a, rsvps };
  const um = await userMapFor([...rsvps.map((r) => r.userId), a.organizerId]);
  return json({ activity: activityDTO(fresh, um, viewer) });
}
