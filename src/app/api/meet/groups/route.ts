import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { ObjectId } from "mongodb";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { coverFor } from "@/lib/covers";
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
  // Groups in your city, plus any you are in elsewhere.
  const docs = await d
    .collection("groups")
    .find(me.city ? { $or: [{ city: me.city }, { "members.userId": myId }] } : {})
    .limit(24)
    .toArray();

  // Faces: first 5 members per group, one users query.
  type Member = { userId: unknown };
  const memberIds = [...new Set(docs.flatMap((g) => ((g.members as Member[]) ?? []).slice(0, 5).map((m) => String(m.userId))))].filter((x) => ObjectId.isValid(x));
  const users = await d
    .collection("users")
    .find({ _id: { $in: memberIds.map((x) => new ObjectId(x)) } }, { projection: { photo: 1, avatarSeed: 1, gender: 1 } })
    .toArray();
  const face = new Map(users.map((u) => [String(u._id), (u.photo as string) || portraitFor((u.avatarSeed as string) ?? String(u._id), u.gender as string)]));

  // Next linked session per group (the first upcoming plan with this groupId).
  const acts = await d
    .collection("activities")
    .find({ groupId: { $in: docs.map((g) => g._id) }, startAt: { $gte: new Date(Date.now() - 2 * 3600 * 1000) } }, { projection: { groupId: 1, startAt: 1, durationMins: 1, rsvps: 1 } })
    .sort({ startAt: 1 })
    .toArray();
  const next = new Map<string, { id: string; startAt: string; durationMins: number; going: number }>();
  for (const a of acts) {
    const k = String(a.groupId);
    if (!next.has(k))
      next.set(k, {
        id: String(a._id),
        startAt: new Date(a.startAt as string | Date).toISOString(),
        durationMins: (a.durationMins as number) ?? 90,
        going: ((a.rsvps as { status: string }[]) ?? []).filter((r) => r.status === "in").length,
      });
  }

  const groups = docs.map((g) => {
    const members = (g.members as Member[]) ?? [];
    return {
      id: String(g._id),
      name: g.name as string,
      category: pretty(g.category as string),
      categoryId: g.category as string,
      neighborhood: (g.neighborhood as string) ?? "Nearby",
      description: (g.description as string) ?? "",
      memberCount: members.length,
      joined: members.some((m) => String(m.userId) === myId),
      womenOnly: Boolean(g.womenOnly),
      cover: coverFor(g.category as string, (g.coverSeed as string) ?? String(g._id)),
      faces: members.slice(0, 5).map((m) => face.get(String(m.userId))).filter(Boolean),
      recurringDays: (g.recurringDays as string[]) ?? [],
      recurringTime: (g.recurringTime as string) ?? "",
      next: next.get(String(g._id)) ?? null,
    };
  });

  return NextResponse.json({ groups });
}
