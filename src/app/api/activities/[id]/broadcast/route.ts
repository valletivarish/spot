import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";

// Reminder/confirm ladder — night-before host broadcast to all attendees.
export async function POST(req: Request, ctx: RouteContext<"/api/activities/[id]/broadcast">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const { action } = (await req.json().catch(() => ({}))) as { action?: "confirm" | "cancel" };

  const cols = await db();
  const a = await cols.activities.findOne({ _id: new ObjectId(id) });
  if (!a) return fail("Not found", 404);
  if (a.organizerId.toString() !== user._id!.toString()) return fail("Host only", 403);

  const attendees = (a.rsvps ?? []).filter((r) => r.status === "in").map((r) => r.userId);
  const cancel = action === "cancel";
  const text = cancel
    ? `"${a.title}" was cancelled by the host.`
    : `Host confirmed: "${a.title}" is on — see you at ${a.venueName ?? a.neighborhood}!`;

  if (attendees.length) {
    await cols.notifications.insertMany(
      attendees.map((uid) => ({
        userId: uid, kind: cancel ? "cancel" : "confirm", text,
        href: `/spots/${id}`, read: false, createdAt: new Date(),
      }))
    );
  }
  if (cancel) await cols.activities.updateOne({ _id: a._id }, { $set: { status: "cancelled" } });
  return json({ ok: true, notified: attendees.length });
}
