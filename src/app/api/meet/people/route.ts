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
  const myInterests = new Set<string>(me.interests ?? []);
  const myNbhd = me.neighborhood;

  const myId = String(me._id);
  const [docs, myPlans] = await Promise.all([
    d.collection("users").find(me.city ? { city: me.city } : {}).limit(80).toArray(),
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

  const people = docs
    .filter(
      (u) =>
        String(u._id) !== String(me._id) &&
        !blocked.has(String(u._id)) &&
        !((u.blockedIds as string[]) ?? []).map(String).includes(String(me._id))
    )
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
        shared: shared.map(pretty),
        sharedCount: shared.length,
        photo: portraitFor(seed, u.gender as string),
      };
    })
    .sort((a, b) => Number(!!b.samePlan) - Number(!!a.samePlan) || b.sharedCount - a.sharedCount || Number(b.sameArea) - Number(a.sameArea))
    .slice(0, 18);

  return NextResponse.json({ people, you: { neighborhood: myNbhd ?? "your area" } });
}
