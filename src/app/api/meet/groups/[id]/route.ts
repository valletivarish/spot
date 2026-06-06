import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { portraitFor } from "@/lib/photos";

const CAT: Record<string, string> = Object.fromEntries(
  (DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label])
);
const pretty = (id: string) => CAT[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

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
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const g = await d.collection("groups").findOne({ _id: new ObjectId(id) });
  if (!g) return NextResponse.json({ error: "not found" }, { status: 404 });

  const myId = String(me._id);
  const members = (g.members as { userId: string; role: string }[]) ?? [];
  const ids = members.map((m) => m.userId);
  const users = await d.collection("users").find({ _id: { $in: ids.map((x) => new ObjectId(x)) } }).toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  // Recurring cadence + next 4 weeks of real, RSVP-able sessions linked to this group.
  const days = (g.recurringDays as string[]) ?? [];
  const cadence = days.length ? `${days.map((dy) => DAY_LABEL[dy] ?? dy).join(" & ")} · ${fmtTime(g.recurringTime as string)}` : "";
  const now = Date.now();
  const horizon = new Date(now + 28 * 24 * 3600 * 1000);
  const acts = await d
    .collection("activities")
    .find({ groupId: g._id, startAt: { $gte: new Date(now - 2 * 3600 * 1000), $lte: horizon } })
    .sort({ startAt: 1 })
    .limit(8)
    .toArray();
  const sessions = acts.map((a) => {
    const going = ((a.rsvps as { status: string }[]) ?? []).filter((r) => r.status === "in").length;
    const cap = (a.capacity as number) ?? 0;
    return {
      id: String(a._id),
      title: a.title as string,
      when: whenLabel(new Date(a.startAt as string | Date)),
      venue: (a.venueName as string) ?? "",
      going,
      spotsLeft: Math.max(0, cap - going),
    };
  });

  return NextResponse.json({
    id: String(g._id),
    name: g.name,
    category: pretty(g.category as string),
    neighborhood: g.neighborhood ?? "Nearby",
    description: g.description ?? "",
    womenOnly: Boolean(g.womenOnly),
    memberCount: members.length,
    cadence,
    sessions,
    joined: members.some((m) => m.userId === myId),
    members: members.slice(0, 24).map((m) => {
      const u = byId.get(m.userId);
      return {
        id: m.userId,
        name: u?.name ?? "Member",
        role: m.role,
        photo: portraitFor(u?.avatarSeed ?? m.userId, u?.gender as string),
      };
    }),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const { action } = await req.json().catch(() => ({}));
  const d = await getDb();
  const myId = String(me._id);

  if (action === "leave") {
    await d.collection("groups").updateOne({ _id: new ObjectId(id) }, { $pull: { members: { userId: myId } } } as never);
    return NextResponse.json({ joined: false });
  }
  await d.collection("groups").updateOne({ _id: new ObjectId(id) }, { $pull: { members: { userId: myId } } } as never);
  await d.collection("groups").updateOne(
    { _id: new ObjectId(id) },
    { $push: { members: { userId: myId, role: "member", joinedAt: new Date(), attendance: 0 } } } as never
  );
  return NextResponse.json({ joined: true });
}
