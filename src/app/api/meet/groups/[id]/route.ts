import { plansFor, viewerOf } from "@/lib/audience";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { asIds } from "@/lib/follows";
import { womenOnlyBlock } from "@/lib/womenOnly";
import { cleanId } from "@/lib/ids";
import { notify } from "@/lib/notify";
import { leaveGroup } from "@/lib/groupLeave";
import { pretty } from "@/lib/categoryLabel";
import { photoOf } from "@/lib/photos";
import { coverFor } from "@/lib/covers";

const DAY_LABEL: Record<string, string> = { sun: "Sun", mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat" };
function fmtTime(t?: string) {
  if (!t || !t.includes(":")) return "";
  const [h, m] = t.split(":").map(Number);
  const am = h < 12;
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:${String(m).padStart(2, "0")} ${am ? "AM" : "PM"}`;
}
function whenLabel(dt: Date) {
  const day = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(dt);
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(dt);
  return `${day} · ${time}`;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const g = await d.collection("groups").findOne({ _id: new ObjectId(id) });
  if (!g) return NextResponse.json({ error: "not found" }, { status: 404 });

  const myId = String(me._id);
  const members = (g.members as { userId: string; role: string; attendance?: number }[]) ?? [];
  const v = await viewerOf(d, me);
  // people you blocked, or who blocked you, aren't listed; the count stays true
  const listed = members.filter((m) => !v.ties.hidden.has(String(m.userId))).slice(0, 24);
  const users = await d.collection("users").find({ _id: { $in: asIds(listed.map((m) => String(m.userId))) } }).toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  // Recurring cadence + next 4 weeks of real, RSVP-able sessions linked to this group.
  const days = (g.recurringDays as string[]) ?? [];
  const cadence = days.length ? `${days.map((dy) => DAY_LABEL[dy] ?? dy).join(" & ")} · ${fmtTime(g.recurringTime as string)}` : "";
  const now = Date.now();
  const horizon = new Date(now + 28 * 24 * 3600 * 1000);
  const acts = await d
    .collection("activities")
    .find({ ...plansFor(v), groupId: g._id, startAt: { $gte: new Date(now - 2 * 3600 * 1000), $lte: horizon } })
    .sort({ startAt: 1 })
    .limit(8)
    .toArray();
  const sessions = acts.map((a) => {
    const going = ((a.rsvps as { status: string }[]) ?? []).filter((r) => r.status === "in").length;
    const cap = (a.capacity as number) ?? 0;
    return {
      id: String(a._id),
      title: a.title as string,
      startAt: new Date(a.startAt as string | Date).toISOString(),
      durationMins: (a.durationMins as number) ?? 90,
      cover: coverFor(a.category as string, (a.coverSeed as string) ?? String(a._id)),
      when: whenLabel(new Date(a.startAt as string | Date)),
      venue: (a.venueName as string) ?? "",
      going,
      spotsLeft: Math.max(0, cap - going),
    };
  });

  return NextResponse.json({
    id: String(g._id),
    name: g.name,
    category: pretty(g.category),
    categoryId: String(g.category ?? ""),
    neighborhood: g.neighborhood ?? "Nearby",
    description: g.description ?? "",
    womenOnly: Boolean(g.womenOnly),
    // why a woman-only group is closed to you, when it is
    ...(g.womenOnly && !members.some((m) => String(m.userId) === myId) && womenOnlyBlock(me) ? { joinReason: womenOnlyBlock(me) } : {}),
    memberCount: members.length,
    cadence,
    sessions,
    cover: coverFor(g.category as string, (g.coverSeed as string) ?? String(g._id)),
    recurringDays: days,
    recurringTime: (g.recurringTime as string) ?? "",
    joined: members.some((m) => String(m.userId) === myId),
    members: listed.map((m) => {
      const u = byId.get(String(m.userId));
      return {
        id: String(m.userId),
        name: u?.name ?? "Member",
        role: m.role,
        photo: photoOf(u),
        attendance: m.attendance ?? 0,
      };
    }),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const { action } = await req.json().catch(() => ({}));
  const d = await getDb();
  const myId = String(me._id);

  const g = await d.collection("groups").findOne({ _id: new ObjectId(id) }, { projection: { name: 1, members: 1, womenOnly: 1 } });
  if (!g) return NextResponse.json({ error: "not found" }, { status: 404 });
  const members = (g.members as { userId: string; role: string }[]) ?? [];
  const mine = members.find((m) => String(m.userId) === myId);

  if (action === "leave") {
    if (!mine) return NextResponse.json({ ok: true, joined: false, closed: false });
    const { heir, closed } = await leaveGroup(d, g._id, myId, members);
    if (heir) await notify(heir, "join", `You run ${g.name} now that ${me.name} has left`, `/meet/groups/${id}`, me._id);
    return NextResponse.json({ ok: true, joined: false, closed });
  }
  // already in: nothing changes (an admin tapping Join again stays admin)
  if (mine) return NextResponse.json({ joined: true });
  const no = g.womenOnly ? womenOnlyBlock(me) : null;
  if (no) return NextResponse.json({ error: no }, { status: 403 });
  const r = await d.collection("groups").updateOne(
    { _id: g._id, "members.userId": { $ne: myId } },
    // whoever joins a group nobody runs, runs it
    [{ $set: { members: { $ifNull: ["$members", []] } } }, { $set: { members: { $concatArrays: ["$members", [{ userId: myId, role: { $cond: [{ $in: ["admin", "$members.role"] }, "member", "admin"] }, joinedAt: "$$NOW", attendance: 0 }]] } } }]
  );
  if (!r.matchedCount && !(await d.collection("groups").findOne({ _id: g._id }, { projection: { _id: 1 } }))) return NextResponse.json({ error: "This group has closed" }, { status: 404 });
  if (r.modifiedCount) {
    for (const a of members.filter((m) => m.role === "admin")) await notify(a.userId, "join", `${me.name} joined ${g.name}`, `/meet/groups/${id}`, me._id);
  }
  return NextResponse.json({ joined: true });
}
