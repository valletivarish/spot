import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { hashString } from "@/lib/utils";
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

  const docs = await d.collection("users").find({}).limit(80).toArray();
  const blocked = new Set(((me.blockedIds as string[]) ?? []).map(String));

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
        age: typeof u.age === "number" ? u.age : 22 + (hashString(seed) % 13),
        neighborhood: (u.neighborhood as string) ?? "Nearby",
        sameArea: u.neighborhood === myNbhd,
        shared: shared.map(pretty),
        sharedCount: shared.length,
        photo: portraitFor(seed, u.gender as string),
      };
    })
    .sort((a, b) => Number(b.sameArea) - Number(a.sameArea) || b.sharedCount - a.sharedCount)
    .slice(0, 18);

  return NextResponse.json({ people, you: { neighborhood: myNbhd ?? "your area" } });
}
