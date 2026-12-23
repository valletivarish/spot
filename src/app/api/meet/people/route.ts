import { NextResponse } from "next/server";
import { isNewcomer } from "@/lib/newcomer";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { portraitFor } from "@/lib/photos";
import { friendMap, friendsOf, mutualCount } from "@/lib/friends";

const CAT: Record<string, string> = Object.fromEntries(
  (DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label])
);
const pretty = (id: string) => CAT[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

const RANK = { received: 0, none: 1, sent: 1, friends: 2 } as const;
const rank = (s: keyof typeof RANK) => RANK[s];

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const myInterests = new Set<string>(me.interests ?? []);
  const myNbhd = me.neighborhood;

  const myId = String(me._id);
  const [docs, myPlans] = await Promise.all([
    d.collection("users").find({ ...(me.city ? { city: me.city } : {}), name: { $nin: ["", null] } }).limit(80).toArray(),
    d
      .collection("activities")
      .find({ startAt: { $gte: new Date() }, rsvps: { $elemMatch: { userId: myId, status: "in" } } }, { projection: { title: 1, rsvps: 1 } })
      .sort({ startAt: 1 })
      .toArray(),
  ]);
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
  const [mine, theirFriends] = await Promise.all([friendMap(d, myId), friendsOf(d, visible.map((u) => String(u._id)))]);
  const myFriends = new Set([...mine].filter(([, s]) => s === "friends").map(([id]) => id));

  const people = visible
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
        photo: portraitFor(seed, u.gender as string),
        friend: mine.get(String(u._id)) ?? "none",
        mutual: mutualCount(myFriends, theirFriends.get(String(u._id))),
      };
    })
    // requests waiting on you first, then new people (most in common first; newcomers who share an interest lead the strangers), friends you already have last
    .sort((a, b) => rank(a.friend) - rank(b.friend) || b.mutual - a.mutual || Number(!!b.samePlan) - Number(!!a.samePlan) || Number(b.newHere && b.sharedCount > 0) - Number(a.newHere && a.sharedCount > 0) || b.sharedCount - a.sharedCount || Number(b.sameArea) - Number(a.sameArea))
    .slice(0, 24);

  return NextResponse.json({ people, friendCount: myFriends.size, you: { neighborhood: myNbhd ?? "your area", city: me.city ?? "" } });
}
