import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { coverFor } from "@/lib/covers";
import { portraitFor } from "@/lib/photos";

const CAT: Record<string, string> = Object.fromEntries(
  (DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label])
);
const pretty = (id: string) => CAT[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

function whenLabel(d: Date) {
  const day = new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }).format(d);
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(d);
  return `${day}, ${time}`;
}

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const now = Date.now();
  const acts = await d.collection("activities").find({}).toArray();

  const upcoming = acts
    .map((a) => ({ a, start: new Date(a.startAt as string | Date) }))
    .filter((x) => x.start.getTime() >= now - 2 * 3600 * 1000)
    .sort((x, y) => x.start.getTime() - y.start.getTime())
    .slice(0, 20);

  // Faces of who's going: one users query for every attendee shown.
  type Rsvp = { userId: unknown; status: string };
  const ins = (a: Record<string, unknown>) => ((a.rsvps as Rsvp[]) ?? []).filter((r) => r.status === "in");
  const faceIds = [...new Set(upcoming.flatMap(({ a }) => ins(a).slice(0, 5).map((r) => String(r.userId))))];
  const users = await d
    .collection("users")
    .find({ _id: { $in: faceIds.map((id) => new ObjectId(id)) } }, { projection: { photo: 1, avatarSeed: 1, gender: 1 } })
    .toArray();
  const face = new Map(users.map((u) => [String(u._id), (u.photo as string) || portraitFor((u.avatarSeed as string) ?? String(u._id), u.gender as string)]));
  const meId = String(me._id);

  const plans = upcoming.map(({ a, start }) => {
      const going = ins(a).length;
      const capacity = (a.capacity as number) ?? 0;
      const coords = (a.location as { coordinates?: number[] } | undefined)?.coordinates;
      return {
        id: String(a._id),
        title: a.title as string,
        category: pretty(a.category as string),
        neighborhood: (a.neighborhood as string) ?? "Nearby",
        venue: (a.venueName as string) ?? "",
        when: whenLabel(start),
        startAt: start.toISOString(),
        durationMins: (a.durationMins as number) ?? 90,
        categoryId: a.category as string,
        cover: coverFor(a.category as string, (a.coverSeed as string) ?? String(a._id)),
        faces: ins(a).slice(0, 5).map((r) => face.get(String(r.userId))).filter(Boolean),
        imIn: ins(a).some((r) => String(r.userId) === meId),
        groupId: a.groupId ? String(a.groupId) : null,
        going,
        capacity,
        spotsLeft: Math.max(0, capacity - going),
        womenOnly: Boolean(a.womenOnly),
        recurring: a.recurrence && a.recurrence !== "once",
        lat: coords ? coords[1] : null,
        lng: coords ? coords[0] : null,
      };
    });

  return NextResponse.json({ plans });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!b.title || !String(b.title).trim() || !b.startAt) {
    return NextResponse.json({ error: "title and time required" }, { status: 400 });
  }
  const d = await getDb();
  const myId = String(me._id);
  const lat = Number(b.lat);
  const lng = Number(b.lng);
  const location =
    Number.isFinite(lat) && Number.isFinite(lng) ? { type: "Point", coordinates: [lng, lat] } : me.location ?? null;
  const doc = {
    title: String(b.title).trim().slice(0, 120),
    description: String(b.description ?? "").slice(0, 600),
    category: b.category ?? "cafe",
    coverSeed: String(b.category ?? "cafe"), // matches the live preview on /meet/create
    organizerId: myId,
    venueName: String(b.venueName ?? "").slice(0, 120),
    neighborhood: me.neighborhood ?? "",
    city: me.city ?? "",
    location,
    startAt: new Date(b.startAt),
    durationMins: Number(b.durationMins) || 60,
    capacity: Math.min(50, Math.max(2, Number(b.capacity) || 8)),
    skillLevel: b.skillLevel ?? "all-levels",
    womenOnly: Boolean(b.womenOnly),
    access: "public",
    recurrence: "once",
    rsvps: [{ userId: myId, status: "in", at: new Date() }],
    status: "active",
    createdAt: new Date(),
    groupId: null,
  };
  const r = await d.collection("activities").insertOne(doc);
  return NextResponse.json({ id: String(r.insertedId) });
}
