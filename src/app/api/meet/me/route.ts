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

  const [groupsJoined, plansJoined] = await Promise.all([
    d.collection("groups").countDocuments({ "members.userId": myId }),
    d.collection("activities").countDocuments({ rsvps: { $elemMatch: { userId: myId, status: "in" } } }),
  ]);

  return NextResponse.json({
    name: me.name,
    neighborhood: me.neighborhood ?? "Nearby",
    city: me.city ?? "",
    photo: portraitFor(me.avatarSeed ?? myId, me.gender),
    interests: (me.interests ?? []).map(pretty),
    streak: me.streak ?? 0,
    groupsJoined,
    plansJoined,
  });
}
