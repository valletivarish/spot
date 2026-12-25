import { ObjectId, type Binary } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { datingStatus } from "@/lib/datingAccess";
import { hiddenFor } from "@/lib/dating";

const none = (status: number) => new Response(null, { status, headers: { "cache-control": "no-store" } });

// A profile photo's bytes. Friends photos: anyone signed in, unless one of you blocked the other.
// Dating photos: only while both of you are in Dating, so a copied link can't out anyone.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return none(401);
  const { id } = await params;
  if (!ObjectId.isValid(id)) return none(400);
  const d = await getDb();
  const p = await d.collection("photos").findOne({ _id: new ObjectId(id) });
  if (!p) return none(404);
  const owner = String(p.userId);
  if (owner !== String(me._id) && !(me.roles ?? []).includes("founder")) {
    if ((await hiddenFor(d, me)).has(owner)) return none(404);
    if (p.kind === "dating") {
      if (datingStatus(me) === "new") return none(404);
      const them = await d.collection("users").findOne({ _id: new ObjectId(owner), datingJoinedAt: { $exists: true } }, { projection: { _id: 1 } });
      if (!them) return none(404);
    }
  }
  return new Response(new Uint8Array((p.data as Binary).value()), {
    // an hour, not forever: a photo that's taken down should go away
    headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff" },
  });
}
