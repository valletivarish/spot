import { sharedFilms } from "@/lib/films";
import { reachOf } from "@/lib/reach";
import { NextResponse } from "next/server";
import { isNewcomer } from "@/lib/newcomer";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { pretty } from "@/lib/categoryLabel";
import { asIds } from "@/lib/follows";
import { photoOf } from "@/lib/photos";
import { friendMap, friendsOf, mutualCount } from "@/lib/friends";

const RANK = { received: 0, none: 1, sent: 1, friends: 2 } as const;
const rank = (s: keyof typeof RANK) => RANK[s];

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const myInterests = new Set<string>(me.interests ?? []);
  const myNbhd = me.neighborhood;

  const myId = String(me._id);
  const mine = await friendMap(d, myId);
  const [recent, myPlans] = await Promise.all([
    // newest first, so the cap keeps new people instead of whoever the database happened to list first
    d.collection("users").find({ city: { $in: await reachOf(d, me) }, name: { $nin: ["", null] } }).sort({ createdAt: -1 }).limit(80).toArray(),
    d
      .collection("activities")
      .find({ startAt: { $gte: new Date() }, status: { $ne: "cancelled" }, rsvps: { $elemMatch: { userId: myId, status: "in" } } }, { projection: { title: 1, rsvps: 1 } })
      .sort({ startAt: 1 })
      .toArray(),
  ]);
  // friends and open requests always make the list, wherever they live or whenever they joined
  const have = new Set(recent.map((u) => String(u._id)));
  const extra = [...mine.keys()].filter((id) => !have.has(id));
  const docs = [...recent, ...(extra.length ? await d.collection("users").find({ _id: { $in: asIds(extra.slice(0, 300)) }, name: { $nin: ["", null] } }).toArray() : [])];
  // "Also going to Sunday box cricket": the first upcoming plan you are both in.
  const samePlan = new Map<string, string>();
  for (const a of myPlans)
    for (const r of (a.rsvps as { userId: string; status: string }[]) ?? [])
      if (r.status === "in" && !samePlan.has(r.userId)) samePlan.set(r.userId, a.title as string);
  const blocked = new Set((me.blockedIds ?? []).map((x) => String(x)));
  const visible = docs.filter(
    (u) =>
      String(u._id) !== String(me._id) &&
      !blocked.has(String(u._id)) &&
      !((u.blockedIds as string[]) ?? []).map(String).includes(String(me._id))
  );
  const theirFriends = await friendsOf(d, visible.map((u) => String(u._id)));
  const myFriends = new Set([...mine].filter(([, s]) => s === "friends").map(([id]) => id));

  const ranked = visible
    .map((u) => {
      const interests: string[] = u.interests ?? [];
      const shared = interests.filter((i) => myInterests.has(i));
      const seed = u.avatarSeed ?? String(u._id);
      return {
        id: String(u._id),
        name: u.name as string,
        samePlan: samePlan.get(String(u._id)) ?? null,
        neighborhood: (u.neighborhood as string) ?? "Nearby",
        sameArea: u.neighborhood === myNbhd,
        newHere: isNewcomer(u as { cityTenure?: unknown; createdAt?: Date }),
        shared: shared.map(pretty),
        sharedCount: shared.length,
        film: sharedFilms(me.films, u.films)[0] ?? null,
        photo: photoOf(u),
        friend: mine.get(String(u._id)) ?? "none",
        mutual: mutualCount(myFriends, theirFriends.get(String(u._id))),
      };
    })
    // requests waiting on you first, then new people (most in common first; newcomers who share an interest lead the strangers), friends you already have last
    .sort((a, b) => rank(a.friend) - rank(b.friend) || b.mutual - a.mutual || Number(!!b.samePlan) - Number(!!a.samePlan) || Number(b.newHere && b.sharedCount > 0) - Number(a.newHere && a.sharedCount > 0) || Number(!!b.film) + b.sharedCount - Number(!!a.film) - a.sharedCount || Number(b.sameArea) - Number(a.sameArea));
  // 24 of everyone, and every friend and open request on top of that
  const top = new Set(ranked.slice(0, 24));
  const people = ranked.filter((p) => top.has(p) || p.friend !== "none");

  return NextResponse.json({ people, friendCount: myFriends.size, you: { neighborhood: myNbhd ?? "your area", city: me.city ?? "" } });
}
