import { plansFor, viewerOf } from "@/lib/audience";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { coverFor } from "@/lib/covers";
import { photoOf } from "@/lib/photos";
import { friendMap, friendsOf, mutualCount } from "@/lib/friends";
import { categoriesFor, escapeRegex } from "@/lib/search";

const CATS = DEFAULT_CATEGORIES as { id: string; label: string }[];
const LABEL: Record<string, string> = Object.fromEntries(CATS.map((c) => [c.id, c.label]));
const area = (s: unknown) => (typeof s === "string" && s !== "Nearby" ? s : "");
const pretty = (id: string) => LABEL[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

/**
 * One box for the whole app: plans coming up, weekly groups, and people, matched on
 * names, places and activities ("cricket", "Gachibowli", "Meera").
 */
export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ q, plans: [], groups: [], people: [] });

  const d = await getDb();
  const myId = String(me._id);
  const rx = new RegExp(escapeRegex(q), "i");
  const cats = categoriesFor(q, CATS); // "cricket" also finds plans filed under box-cricket
  const city = me.city ? { city: me.city } : {};

  const blocked = new Set((me.blockedIds ?? []).map(String));
  const [acts, groups, users] = await Promise.all([
    d
      .collection("activities")
      .find({
        ...city,
        startAt: { $gte: new Date(Date.now() - 3600 * 1000) },
        tableId: { $exists: false }, // Saturday Tables are only for the people seated
        $and: [plansFor(await viewerOf(d, me))],
        $or: [{ title: rx }, { venueName: rx }, { neighborhood: rx }, { category: { $in: cats } }],
      })
      .sort({ startAt: 1 })
      .limit(8)
      .toArray(),
    d
      .collection("groups")
      .find({ ...city, $or: [{ name: rx }, { neighborhood: rx }, { category: { $in: cats } }] })
      .limit(6)
      .toArray(),
    d
      .collection("users")
      .find({ ...city, _id: { $ne: new ObjectId(myId) }, $or: [{ name: rx }, { username: rx }, { neighborhood: rx }] })
      .limit(20)
      .toArray(),
  ]);

  const visible = users
    .filter((u) => !blocked.has(String(u._id)) && !((u.blockedIds as unknown[]) ?? []).map(String).includes(myId))
    .slice(0, 8);
  const [mine, theirs] = await Promise.all([friendMap(d, myId), friendsOf(d, visible.map((u) => String(u._id)))]);
  const myFriends = new Set([...mine].filter(([, s]) => s === "friends").map(([id]) => id));

  return NextResponse.json({
    q,
    plans: acts.map((a) => {
      const going = ((a.rsvps as { userId: string; status: string }[]) ?? []).filter((r) => r.status === "in");
      return {
        id: String(a._id),
        title: a.title as string,
        category: pretty(a.category as string),
        startAt: new Date(a.startAt as string | Date).toISOString(),
        durationMins: Number(a.durationMins) || 90,
        venueName: (a.venueName as string) ?? "",
        neighborhood: area(a.neighborhood),
        going: going.length,
        imIn: going.some((r) => r.userId === myId),
        cover: coverFor(a.category as string, (a.coverSeed as string) ?? String(a._id)),
      };
    }),
    groups: groups.map((g) => {
      const members = (g.members as { userId: unknown }[]) ?? [];
      return {
        id: String(g._id),
        name: g.name as string,
        category: pretty(g.category as string),
        neighborhood: area(g.neighborhood),
        memberCount: members.length,
        joined: members.some((m) => String(m.userId) === myId),
        cover: coverFor(g.category as string, (g.coverSeed as string) ?? String(g._id)),
      };
    }),
    people: visible.map((u) => ({
      id: String(u._id),
      name: u.name as string,
      neighborhood: area(u.neighborhood),
      photo: photoOf(u),
      friend: mine.get(String(u._id)) ?? "none",
      mutual: mutualCount(myFriends, theirs.get(String(u._id))),
    })),
  });
}
