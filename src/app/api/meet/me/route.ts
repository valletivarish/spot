import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { portraitFor } from "@/lib/photos";

const CAT: Record<string, string> = Object.fromEntries(
  (DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label])
);
const pretty = (id: string) => CAT[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const myId = String(me._id);

  const [groupsJoined, plansJoined, postDocs] = await Promise.all([
    d.collection("groups").countDocuments({ "members.userId": myId }),
    d.collection("activities").countDocuments({ rsvps: { $elemMatch: { userId: myId, status: "in" } } }),
    d.collection("posts").find({ authorId: myId }).sort({ createdAt: -1 }).limit(12).toArray(),
  ]);

  const ago = (dt?: Date | string) => {
    if (!dt) return "";
    const m = Math.floor((Date.now() - new Date(dt).getTime()) / 60000);
    if (m < 60) return `${Math.max(1, m)}m`;
    const h = Math.floor(m / 60);
    return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
  };

  return NextResponse.json({
    name: me.name,
    neighborhood: me.neighborhood ?? "Nearby",
    city: me.city ?? "",
    photo: portraitFor(me.avatarSeed ?? myId, me.gender),
    interests: (me.interests ?? []).map(pretty),
    streak: me.streak ?? 0,
    groupsJoined,
    plansJoined,
    posts: postDocs.map((p) => ({
      id: String(p._id),
      text: (p.text as string) ?? "",
      image: (p.image as string) ?? null,
      likeCount: ((p.likes as string[]) ?? []).length,
      ago: ago(p.createdAt as Date),
    })),
  });
}
