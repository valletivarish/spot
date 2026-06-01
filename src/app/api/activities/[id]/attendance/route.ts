import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";

// No-show accountability: host marks who actually showed up.
export async function POST(req: Request, ctx: RouteContext<"/api/activities/[id]/attendance">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const { showedIds } = (await req.json().catch(() => ({}))) as { showedIds?: string[] };

  const cols = await db();
  const a = await cols.activities.findOne({ _id: new ObjectId(id) });
  if (!a) return fail("Not found", 404);
  if (a.organizerId.toString() !== user._id!.toString()) return fail("Host only", 403);

  const showed = new Set(showedIds ?? []);
  const firstTime = a.status !== "completed";
  const ins = (a.rsvps ?? []).filter((r) => r.status === "in");
  const rsvps = (a.rsvps ?? []).map((r) =>
    r.status === "in" ? { ...r, showed: showed.has(r.userId.toString()) } : r
  );
  await cols.activities.updateOne({ _id: a._id }, { $set: { rsvps, status: "completed" } });

  // Update reputation once (on first marking) — attended vs no-show.
  if (firstTime) {
    for (const r of ins) {
      const did = showed.has(r.userId.toString());
      await cols.users.updateOne({ _id: r.userId }, { $inc: did ? { attended: 1 } : { noShows: 1 } });
    }
  }
  return json({ ok: true, showed: [...showed] });
}
