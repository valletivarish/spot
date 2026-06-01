import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { activityDTO, userMapFor, metSetFor } from "@/lib/enrich";
import { distanceKm } from "@/lib/utils";
import { pointFor } from "@/lib/geo";
import type { Activity, Group } from "@/lib/types";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams;
  const viewer = await getCurrentUser();
  const cols = await db();

  const filter: Record<string, unknown> = { status: "active", startAt: { $gte: new Date() } };
  if (q.get("category")) filter.category = q.get("category");
  if (q.get("skill")) filter.skillLevel = q.get("skill");
  if (q.get("womenOnly") === "true") filter.womenOnly = true;
  if (q.get("group")) filter.groupId = new ObjectId(q.get("group")!);

  const time = q.get("time") ?? "week";
  const now = Date.now();
  const days = time === "today" ? 1 : time === "weekend" || time === "week" ? 7 : 60;
  (filter.startAt as Record<string, Date>).$lte = new Date(now + days * 86400e3);

  let docs = await cols.activities.find(filter).sort({ startAt: 1 }).limit(200).toArray();

  const ids = [...docs.flatMap((a) => a.rsvps?.map((r) => r.userId) ?? []), ...docs.map((a) => a.organizerId)];
  const um = await userMapFor(ids);

  // Prefer live coords from the query (current location), then stored, then nb centroid.
  const qLng = q.get("lng"), qLat = q.get("lat");
  const viewerLoc =
    qLng && qLat
      ? { type: "Point" as const, coordinates: [Number(qLng), Number(qLat)] as [number, number] }
      : viewer?.location ?? pointFor(q.get("nb") ?? undefined);
  const metSet = await metSetFor(viewer);
  let dtos = docs.map((a) => {
    const dto = activityDTO(a, um, viewer, metSet);
    if (a.location) dto.distanceKm = distanceKm(viewerLoc.coordinates, a.location.coordinates);
    return dto;
  });

  const radius = q.get("radius") ? Number(q.get("radius")) : undefined;
  if (radius) dtos = dtos.filter((d) => (d.distanceKm ?? 0) <= radius);

  const sort = q.get("sort") ?? "soonest";
  if (sort === "nearest") dtos.sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));
  else if (sort === "popular") dtos.sort((a, b) => b.going / b.capacity - a.going / a.capacity);

  return json({ activities: dtos });
}

export async function POST(req: Request) {
  const viewer = await getCurrentUser();
  if (!viewer) return fail("Sign in to create a Spot", 401);
  const b = await req.json().catch(() => ({}));

  if (!b.title || !b.category || !b.startAt) return fail("Title, category and time are required");
  const cols = await db();

  let groupId: ObjectId | undefined;
  const recurrence = b.recurrence ?? "none";
  if (recurrence !== "none") {
    // Recurring activity anchors a group — create or reuse one.
    const name = b.groupName || `${b.venueName ?? viewer.neighborhood} ${b.title}`;
    const gslug = slug(name);
    const existing = await cols.groups.findOne({ slug: gslug });
    if (existing) groupId = existing._id;
    else {
      const group: Group = {
        name, slug: gslug, category: b.category,
        neighborhood: b.neighborhood ?? viewer.neighborhood ?? "HSR Layout",
        city: viewer.city ?? "Bengaluru", coverSeed: gslug, access: "open", womenOnly: !!b.womenOnly,
        members: [{ userId: viewer._id!, role: "admin", joinedAt: new Date(), attendance: 0 }],
        recurringDays: b.recurringDays ?? [], recurringTime: b.recurringTime, createdAt: new Date(),
      };
      const r = await cols.groups.insertOne(group);
      groupId = r.insertedId;
    }
  }

  const activity: Activity = {
    title: b.title,
    description: b.description,
    category: b.category,
    organizerId: viewer._id!,
    venueId: b.venueId ? new ObjectId(b.venueId) : undefined,
    venueName: b.venueName,
    neighborhood: b.neighborhood ?? viewer.neighborhood ?? "HSR Layout",
    city: viewer.city ?? "Bengaluru",
    location:
      b.lng != null && b.lat != null
        ? { type: "Point", coordinates: [Number(b.lng), Number(b.lat)] }
        : b.venueName
          ? pointFor(b.neighborhood ?? viewer.neighborhood)
          : viewer.location,
    startAt: new Date(b.startAt),
    durationMins: Number(b.durationMins) || 60,
    capacity: Number(b.capacity) || 8,
    skillLevel: b.skillLevel,
    womenOnly: !!b.womenOnly,
    access: b.access ?? "public",
    recurrence,
    groupId,
    rsvps: [{ userId: viewer._id!, status: "in", at: new Date() }],
    coverSeed: slug(b.title),
    status: "active",
    createdAt: new Date(),
  };
  const res = await cols.activities.insertOne(activity);
  await cols.users.updateOne({ _id: viewer._id }, { $inc: { organized: 1 } });
  const um = await userMapFor([viewer._id]);
  return json({ activity: activityDTO({ ...activity, _id: res.insertedId }, um, viewer) }, { status: 201 });
}
