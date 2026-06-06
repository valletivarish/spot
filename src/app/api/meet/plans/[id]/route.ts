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

function whenLabel(d: Date) {
  const day = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(d);
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(d);
  return `${day}, ${time}`;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const a = await d.collection("activities").findOne({ _id: new ObjectId(id) });
  if (!a) return NextResponse.json({ error: "not found" }, { status: 404 });

  const myId = String(me._id);
  const rsvps = (a.rsvps as { userId: string; status: string }[]) ?? [];
  const goingIds = rsvps.filter((r) => r.status === "in").map((r) => r.userId);
  const users = await d.collection("users").find({ _id: { $in: goingIds.map((g) => new ObjectId(g)) } }).toArray();
  const capacity = (a.capacity as number) ?? 0;

  return NextResponse.json({
    id: String(a._id),
    title: a.title,
    category: pretty(a.category as string),
    neighborhood: a.neighborhood ?? "Nearby",
    venue: a.venueName ?? "",
    when: whenLabel(new Date(a.startAt as string | Date)),
    durationMins: a.durationMins ?? 60,
    skillLevel: a.skillLevel ?? "all levels",
    womenOnly: Boolean(a.womenOnly),
    recurring: a.recurrence && a.recurrence !== "once",
    capacity,
    going: goingIds.length,
    spotsLeft: Math.max(0, capacity - goingIds.length),
    imIn: rsvps.some((r) => r.userId === myId && r.status === "in"),
    attendees: users.map((u) => ({
      id: String(u._id),
      name: u.name as string,
      photo: portraitFor(u.avatarSeed ?? String(u._id), u.gender as string),
    })),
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

  if (action === "out") {
    await d.collection("activities").updateOne({ _id: new ObjectId(id) }, { $pull: { rsvps: { userId: myId } } } as never);
    return NextResponse.json({ imIn: false });
  }
  // default: join
  await d.collection("activities").updateOne({ _id: new ObjectId(id) }, { $pull: { rsvps: { userId: myId } } } as never);
  await d.collection("activities").updateOne(
    { _id: new ObjectId(id) },
    { $push: { rsvps: { userId: myId, status: "in", at: new Date() } } } as never
  );
  return NextResponse.json({ imIn: true });
}
