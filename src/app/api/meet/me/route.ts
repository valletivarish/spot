import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { portraitFor } from "@/lib/photos";
import { datingStatus } from "@/lib/datingAccess";
import { isNewcomer } from "@/lib/newcomer";
import { areasOf, placeName } from "@/lib/geo";

const CAT: Record<string, string> = Object.fromEntries(
  (DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label])
);
const pretty = (id: string) => CAT[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const myId = String(me._id);

  const [friendCount, requestCount, groupsJoined, plansJoined, postDocs] = await Promise.all([
    d.collection("friendships").countDocuments({ members: myId, status: "accepted" }),
    d.collection("friendships").countDocuments({ members: myId, status: "pending", requesterId: { $ne: myId } }),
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
    datingOn: datingStatus(me) === "on",
    datingStatus: datingStatus(me),
    newcomer: isNewcomer(me),
    name: me.name,
    neighborhood: placeName(me.neighborhood),
    city: me.city ?? "",
    photo: portraitFor(me.avatarSeed ?? myId, me.gender),
    interests: (me.interests ?? []).map(pretty),
    // for the edit sheet
    bio: me.bio ?? "",
    interestIds: me.interests ?? [],
    areas: await areasIn(me.city),
    streak: me.streak ?? 0,
    groupsJoined,
    plansJoined,
    friendCount,
    requestCount,
    posts: postDocs.map((p) => ({
      id: String(p._id),
      text: (p.text as string) ?? "",
      image: p.hasImage ? `/api/meet/posts/${p._id}/image` : ((p.photo as string) ?? null),
      likeCount: ((p.likes as string[]) ?? []).length,
      ago: ago(p.createdAt as Date),
    })),
  });
}

/** Neighbourhoods people in this city use, so the edit sheet offers real ones. */
async function areasIn(city?: string): Promise<string[]> {
  if (!city) return [];
  const d = await getDb();
  const used = ((await d.collection("users").distinct("neighborhood", { city })) as unknown[]).filter((x): x is string => typeof x === "string" && x.length > 0);
  // the areas we know for a launch city, plus any others people there have named
  return [...new Set([...areasOf(city).map((a) => a.name), ...used])].sort();
}

// Edit your Friends profile: { name?, bio?, neighborhood?, interests? }
export async function PATCH(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const set: Record<string, unknown> = {};
  if (typeof b.name === "string") {
    const name = b.name.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!name) return NextResponse.json({ error: "Add your name" }, { status: 400 });
    set.name = name;
  }
  if (typeof b.bio === "string") set.bio = b.bio.trim().slice(0, 160);
  if (typeof b.neighborhood === "string") {
    if (!(await areasIn(me.city)).includes(b.neighborhood)) return NextResponse.json({ error: "Pick an area from the list" }, { status: 400 });
    set.neighborhood = b.neighborhood;
  }
  if (Array.isArray(b.interests)) {
    const ok = new Set(Object.keys(CAT));
    set.interests = [...new Set(b.interests.filter((x: unknown): x is string => typeof x === "string" && ok.has(x)))].slice(0, 8);
  }
  if (!Object.keys(set).length) return NextResponse.json({ error: "Nothing to save" }, { status: 400 });
  const d = await getDb();
  await d.collection("users").updateOne({ _id: new ObjectId(String(me._id)) }, { $set: set });
  return NextResponse.json({ ok: true });
}
