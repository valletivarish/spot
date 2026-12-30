import { reachOf } from "@/lib/reach";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { allow, tooMany } from "@/lib/rateLimit";
import { asIds } from "@/lib/follows";
import { plansFor, viewerOf } from "@/lib/audience";
import { womenOnlyBlock } from "@/lib/womenOnly";
import { ObjectId, type Document } from "mongodb";
import { CATEGORY_IDS, pretty } from "@/lib/categoryLabel";
import { coverFor } from "@/lib/covers";
import { FACE_FIELDS, photoOf } from "@/lib/photos";
import { distanceKm, latLngOf, neighborhoodByName } from "@/lib/geo";
import { MAX_GROUPS_RUN, parseGroup } from "@/lib/groupDraft";
import { areasIn } from "@/lib/areas";
import { groupReason, groupScore } from "@/lib/groupRank";

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const myId = String(me._id);
  // Groups in your city (newest first, capped), plus every group you are in wherever it is: yours are a separate query so the cap can't push them out.
  const [cityDocs, mineDocs] = await Promise.all([
    d.collection("groups").find({ city: { $in: await reachOf(d, me) } }).sort({ createdAt: -1 }).limit(60).toArray(),
    d.collection("groups").find({ "members.userId": myId }).toArray(),
  ]);
  const seen = new Set(mineDocs.map((g) => String(g._id)));
  const docs = [...mineDocs, ...cityDocs.filter((g) => !seen.has(String(g._id)))];

  // What we rank suggestions by: your friends in it, your interests, and how far away it meets.
  const v = await viewerOf(d, me);
  const { friends: myFriends, hidden } = v.ties;
  const friendIdsInGroups = [...new Set(docs.flatMap((g) => ((g.members as { userId: unknown }[]) ?? []).map((m) => String(m.userId))))].filter((x) => myFriends.has(x) && !hidden.has(x));
  const friendNames = new Map(
    (await d.collection("users").find({ _id: { $in: friendIdsInGroups.filter((x) => ObjectId.isValid(x)).map((x) => new ObjectId(x)) } }, { projection: { name: 1 } }).toArray()).map((u) => [
      String(u._id),
      String(u.name ?? "").split(" ")[0],
    ])
  );
  const interests = new Set(((me as { interests?: string[] }).interests ?? []).map(String));
  const here = latLngOf((me as { location?: unknown }).location) ?? (() => {
    const n = neighborhoodByName(me.neighborhood as string | undefined);
    return n ? { lng: n.center[0], lat: n.center[1] } : null;
  })();

  // Faces: first 5 members per group, one users query.
  type Member = { userId: unknown };
  const firstFive = (g: Document) => ((g.members as Member[]) ?? []).map((m) => String(m.userId)).filter((x) => !hidden.has(x)).slice(0, 5);
  const users = await d
    .collection("users")
    .find({ _id: { $in: asIds(new Set(docs.flatMap(firstFive))) } }, { projection: { ...FACE_FIELDS } })
    .toArray();
  const face = new Map(users.map((u) => [String(u._id), photoOf(u)]));

  // Next linked session per group (the first upcoming plan with this groupId).
  const acts = await d
    .collection("activities")
    .find({ ...plansFor(v), groupId: { $in: docs.map((g) => g._id) }, startAt: { $gte: new Date(Date.now() - 2 * 3600 * 1000) } }, { projection: { groupId: 1, startAt: 1, durationMins: 1, rsvps: 1 } })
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

  const score = new Map<string, number>();
  const groups = docs.map((g) => {
    const members = (g.members as Member[]) ?? [];
    const spot = neighborhoodByName(g.neighborhood as string | undefined);
    const signals = {
      interest: interests.has(String(g.category)),
      km: spot ? distanceKm(here, { lng: spot.center[0], lat: spot.center[1] }) : null,
      friendNames: members.map((m) => friendNames.get(String(m.userId))).filter((n): n is string => !!n),
    };
    score.set(String(g._id), groupScore(signals));
    return {
      km: signals.km,
      why: groupReason(signals, pretty(g.category)),
      friendsIn: signals.friendNames.length,
      id: String(g._id),
      name: g.name as string,
      category: pretty(g.category),
      categoryId: String(g.category ?? ""),
      neighborhood: (g.neighborhood as string) ?? "Nearby",
      description: (g.description as string) ?? "",
      memberCount: members.length,
      joined: members.some((m) => String(m.userId) === myId),
      womenOnly: Boolean(g.womenOnly),
      cover: coverFor(g.category as string, (g.coverSeed as string) ?? String(g._id)),
      faces: firstFive(g).map((x) => face.get(x)).filter(Boolean),
      recurringDays: (g.recurringDays as string[]) ?? [],
      recurringTime: (g.recurringTime as string) ?? "",
      next: next.get(String(g._id)) ?? null,
    };
  });

  // yours first, then the best suggestions
  groups.sort((a, b) => Number(b.joined) - Number(a.joined) || (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0));
  // all of yours, then the best suggestions up to 24 in all
  const yours = groups.filter((g) => g.joined);
  return NextResponse.json({ groups: [...yours, ...groups.filter((g) => !g.joined).slice(0, Math.max(0, 24 - yours.length))] });
}

// Start a group: you're its admin and first member. It meets in your city.
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!me.city) return NextResponse.json({ error: "Set your city first" }, { status: 400 });
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const no = b.womenOnly === true && me.gender === "female" ? womenOnlyBlock(me) : null; // parseGroup answers everyone else
  if (no) return NextResponse.json({ error: no }, { status: 403 });
  const d = await getDb();
  const { draft, problem } = parseGroup(b, CATEGORY_IDS, await areasIn(d, me.city), me.gender as string | undefined);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  const myId = String(me._id);
  const running = await d.collection("groups").countDocuments({ members: { $elemMatch: { userId: myId, role: "admin" } } });
  if (running >= MAX_GROUPS_RUN) return NextResponse.json({ error: `You already run ${MAX_GROUPS_RUN} groups` }, { status: 409 });
  const twin = await d.collection("groups").findOne({ city: me.city, name: { $regex: `^${draft.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });
  if (twin) return NextResponse.json({ error: "There's already a group with that name here", id: String(twin._id) }, { status: 409 });

  if (!(await allow(d, `group:${myId}`, 10, 86400))) return tooMany("You've started a lot of groups today. Try again tomorrow.");

  const now = new Date();
  const doc = {
    name: draft.name,
    // unique in the database, and names repeat across cities
    slug: `${draft.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "group"}-${new ObjectId().toHexString().slice(-8)}`,
    category: draft.category,
    neighborhood: draft.neighborhood,
    city: me.city,
    description: draft.description || `${draft.name}: ${pretty(draft.category)} in ${draft.neighborhood}. Come along.`,
    coverSeed: `${draft.name}-${now.getTime()}`,
    access: "open",
    womenOnly: draft.womenOnly,
    members: [{ userId: myId, role: "admin", joinedAt: now, attendance: 0 }],
    recurringDays: draft.recurringDays,
    recurringTime: draft.recurringTime,
    createdBy: myId,
    createdAt: now,
  };
  const r = await d.collection("groups").insertOne(doc);
  return NextResponse.json({ id: String(r.insertedId) });
}
