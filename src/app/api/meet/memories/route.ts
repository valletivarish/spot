import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { hiddenFor } from "@/lib/dating";
import { coverFor } from "@/lib/covers";

// Everything you've shared, plus recaps from plans you went to, newest first.
export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const myId = String(me._id);

  const [posts, plans] = await Promise.all([
    d.collection("posts").find({ authorId: myId }, { projection: { createdAt: 1, text: 1, photo: 1, likes: 1, venue: 1, neighborhood: 1, hasImage: { $gt: [{ $strLenCP: { $ifNull: ["$image", ""] } }, 0] } } }).sort({ createdAt: -1 }).limit(200).toArray(),
    d.collection("activities")
      .find({ $or: [{ organizerId: { $in: [myId, new ObjectId(myId)] } }, { rsvps: { $elemMatch: { userId: myId, status: "in" } } }] }, { projection: { title: 1, category: 1, venueName: 1 } })
      .toArray(),
  ]);
  const planById = new Map(plans.map((a) => [String(a._id), a]));
  const hidden = await hiddenFor(d, me);
  const recaps = (await d
    .collection("recaps")
    .find({ $or: [{ authorId: myId }, { activityId: { $in: plans.map((a) => a._id) } }] })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray()).filter((r) => !hidden.has(String(r.authorId)));

  const items = [
    ...posts
      .map((p) => ({
        kind: "post" as const,
        id: String(p._id),
        at: new Date(p.createdAt as Date).toISOString(),
        text: (p.text as string) ?? "",
        image: p.hasImage ? `/api/meet/posts/${p._id}/image` : ((p.photo as string) ?? null),
        likeCount: ((p.likes as string[]) ?? []).length,
        place: (p.venue as string) || (p.neighborhood as string) || "",
      }))
      .filter((p) => p.text || p.image),
    ...recaps.map((r) => {
      const a = planById.get(String(r.activityId));
      return {
        kind: "plan" as const,
        id: String(r._id),
        at: new Date(r.createdAt as Date).toISOString(),
        text: (r.caption as string) ?? "",
        image: coverFor(String(a?.category ?? ""), String(r.photoSeed ?? r._id), 600),
        likeCount: ((r.likes as string[]) ?? []).length,
        place: (a?.title as string) ?? (r.neighborhood as string) ?? "",
      };
    }),
  ].sort((x, y) => y.at.localeCompare(x.at));

  return NextResponse.json({ items });
}
