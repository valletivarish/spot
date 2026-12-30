import { askFour } from "@/lib/addaVotes";
import { NOT_CANCELLED, cleanAudience, plansFor, viewerOf } from "@/lib/audience";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { allow, tooMany } from "@/lib/rateLimit";
import { womenOnlyBlock } from "@/lib/womenOnly";
import { pickedSpot, pinSpot, roughSpot } from "@/lib/planSpot";
import { CATEGORY_IDS, pretty } from "@/lib/categoryLabel";
import { coverFor } from "@/lib/covers";
import { FACE_FIELDS, photoOf } from "@/lib/photos";
import { clashLabel, findClash } from "@/lib/clash";
import { friendsGoingLine } from "@/lib/friends";
import { RADII, distanceKm, latLngOf, type Radius } from "@/lib/geo";

const SKILLS = new Set(["all-levels", "beginner", "casual", "intermediate", "advanced", "competitive"]);

function whenLabel(d: Date) {
  const day = new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }).format(d);
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(d);
  return `${day}, ${time}`;
}

export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const now = Date.now();
  const meId = String(me._id);
  // ?radius=5|10 km around where you are (10 by default). Without a location we fall back to your city.
  const asked = Number(new URL(req.url).searchParams.get("radius"));
  const radius: Radius = (RADII as readonly number[]).includes(asked) ? (asked as Radius) : 10;
  const here = latLngOf(me.location);
  // Plans near you, plus any plan you are in wherever it is. Ended plans drop off after 2 h.
  const live = { startAt: { $gte: new Date(now - 2 * 3600 * 1000) } };
  const inCity = here
    ? { ...live, location: { $geoWithin: { $centerSphere: [[here.lng, here.lat], radius / 6378.1] } } }
    : me.city
      ? { ...live, city: me.city }
      : live;
  const v = await viewerOf(d, me);
  const [cityActs, myActs, weekCount] = await Promise.all([
    d.collection("activities").find({ $and: [inCity, plansFor(v), { tableId: { $exists: false } }] }).sort({ startAt: 1 }).limit(40).toArray(),
    d.collection("activities").find({ ...live, ...NOT_CANCELLED, rsvps: { $elemMatch: { userId: meId, status: "in" } } }).toArray(),
    d.collection("activities").countDocuments({ $and: [inCity, plansFor(v)], tableId: { $exists: false }, startAt: { $gte: new Date(now), $lt: new Date(now + 7 * 864e5) } }),
  ]);
  const seen = new Set(cityActs.map((a) => String(a._id)));
  const near = new Set(seen);
  const upcoming = [...cityActs, ...myActs.filter((a) => !seen.has(String(a._id)))]
    .map((a) => ({ a, start: new Date(a.startAt as string | Date) }))
    .sort((x, y) => x.start.getTime() - y.start.getTime());

  // Faces of who's going: one users query for every attendee shown.
  type Rsvp = { userId: unknown; status: string };
  const ins = (a: Record<string, unknown>) => ((a.rsvps as Rsvp[]) ?? []).filter((r) => r.status === "in");
  // who may be shown: nobody blocked either way, though a host still sees guests who blocked them
  const iBlocked = new Set((me.blockedIds ?? []).map(String));
  const shown = (a: Record<string, unknown>) => {
    const hide = String(a.organizerId) === meId ? iBlocked : v.ties.hidden;
    return ins(a).map((r) => String(r.userId)).filter((u) => !hide.has(u));
  };
  // your friends go first in the faces row, and get named ("Meera + 2 friends going")
  const friendsIn = (a: Record<string, unknown>) => shown(a).filter((u) => v.ties.friends.has(u) && u !== meId);
  const faceOrder = (a: Record<string, unknown>) => {
    const f = friendsIn(a);
    return [...f, ...shown(a).filter((u) => !f.includes(u))].slice(0, 5);
  };
  const faceIds = [...new Set(upcoming.flatMap(({ a }) => [...faceOrder(a), ...friendsIn(a)]))].filter((id) => ObjectId.isValid(id));
  const users = await d
    .collection("users")
    .find({ _id: { $in: faceIds.map((id) => new ObjectId(id)) } }, { projection: { ...FACE_FIELDS } })
    .toArray();
  const firstName = new Map(users.map((u) => [String(u._id), String(u.name ?? "").split(" ")[0]]));
  const face = new Map(users.map((u) => [String(u._id), photoOf(u)]));

  const plans = upcoming.map(({ a, start }) => {
      const going = ins(a).length;
      const capacity = (a.capacity as number) ?? 0;
      const at = pinSpot(a);
      return {
        id: String(a._id),
        title: a.title as string,
        category: pretty(a.category),
        neighborhood: (a.neighborhood as string) ?? "Nearby",
        city: (a.city as string) ?? "",
        venue: (a.venueName as string) ?? "",
        when: whenLabel(start),
        startAt: start.toISOString(),
        durationMins: (a.durationMins as number) ?? 90,
        categoryId: String(a.category ?? ""),
        cover: coverFor(a.category as string, (a.coverSeed as string) ?? String(a._id)),
        faces: faceOrder(a).map((u) => face.get(u)).filter(Boolean),
        friendsGoing: friendsGoingLine(friendsIn(a).map((u) => firstName.get(u)).filter((n): n is string => !!n)),
        imIn: ins(a).some((r) => String(r.userId) === meId),
        groupId: a.groupId ? String(a.groupId) : null,
        going,
        capacity,
        spotsLeft: Math.max(0, capacity - going),
        womenOnly: Boolean(a.womenOnly),
        // one-off plans are saved as "once" by the app and "none" by older data
        recurring: typeof a.recurrence === "string" && !["once", "none"].includes(a.recurrence),
        lat: at?.lat ?? null,
        lng: at?.lng ?? null,
        // how far from you, and whether it's inside the radius (your own far-off plans still come back for Going)
        km: distanceKm(here, at),
        near: near.has(String(a._id)),
      };
    });

  return NextResponse.json({
    plans,
    weekCount,
    you: { city: me.city ?? "", place: me.neighborhood ?? "", lat: here?.lat ?? null, lng: here?.lng ?? null, located: !!here, radius },
  });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const text = (x: unknown, max: number) => (typeof x === "string" ? x.trim().slice(0, max) : "");
  const title = text(b.title, 120);
  if (!title || typeof b.startAt !== "string" || !b.startAt) return NextResponse.json({ error: "Add a name and a time" }, { status: 400 });
  const category = b.category ?? "cafe";
  if (typeof category !== "string" || !CATEGORY_IDS.includes(category)) return NextResponse.json({ error: "Pick what the plan is from the list" }, { status: 400 });
  const skillLevel = b.skillLevel ?? "all-levels";
  if (typeof skillLevel !== "string" || !SKILLS.has(skillLevel)) return NextResponse.json({ error: "Pick a level from the list" }, { status: 400 });
  const startAt = new Date(b.startAt);
  if (Number.isNaN(+startAt)) return NextResponse.json({ error: "That time doesn't look right" }, { status: 400 });
  if (+startAt < Date.now() - 60_000) return NextResponse.json({ error: "Pick a time that hasn't passed yet" }, { status: 400 });
  if (+startAt > Date.now() + 365 * 864e5) return NextResponse.json({ error: "Pick a time within the next year" }, { status: 400 });
  const d = await getDb();
  // Hosting puts you in the plan, so it can't sit on top of one you're already going to.
  // 15 min to 12 h: the clash check looks back 12 h, and a negative length would end a plan as it starts
  const durationMins = Math.min(720, Math.max(15, Math.round(Number(b.durationMins) || 60)));
  const clash = await findClash(d, String(me._id), startAt, durationMins);
  if (clash) {
    return NextResponse.json({ error: `You're already going to ${clashLabel(clash)} then. Pick another time or leave that plan.`, code: "clash", clash }, { status: 409 });
  }
  // Posting a session for a group you are in links the plan to it.
  const groupId = cleanId(b.groupId);
  const group = groupId ? await d.collection("groups").findOne({ _id: new ObjectId(groupId), "members.userId": String(me._id) }, { projection: { _id: 1, womenOnly: 1 } }) : null;
  // a women-only group's sessions are women-only, whatever the form said
  const womenOnly = b.womenOnly === true || Boolean(group?.womenOnly);
  const no = womenOnly ? womenOnlyBlock(me) : null;
  if (no) return NextResponse.json({ error: me.gender === "female" ? no : "Only women can host a women-only plan" }, { status: 403 });
  const myId = String(me._id);
  if (!(await allow(d, `plan:${myId}`, 20, 86400))) return tooMany("You've started a lot of plans today. Try again tomorrow.");
  const venueName = text(b.venueName, 120);
  // the picked venue's area when there is one, else yours
  const neighborhood = text(b.neighborhood, 60) || me.neighborhood || "";
  const venue = pickedSpot(venueName, b.lat, b.lng);
  const doc = {
    title,
    description: text(b.description, 600),
    category,
    coverSeed: category, // matches the live preview on /meet/create
    organizerId: myId,
    venueName,
    neighborhood,
    city: me.city ?? "",
    location: venue ?? roughSpot(neighborhood, me.city, me.location),
    ...(venue ? {} : { approx: true }), // the point is only the area, so check-in can't measure from it
    startAt,
    durationMins,
    capacity: Math.min(50, Math.max(2, Math.round(Number(b.capacity)) || 8)),
    skillLevel,
    womenOnly,
    access: "public",
    audience: cleanAudience(b.audience, me.privacy === "private" && !group),
    recurrence: "once",
    rsvps: [{ userId: myId, status: "in", at: new Date() }],
    status: "active",
    createdAt: new Date(),
    groupId: group?._id ?? null,
  };
  const r = await d.collection("activities").insertOne(doc);
  // made from today's question: ask the people in your four, if this plan is one they're allowed to see
  const open = doc.audience.who === "everyone" && !doc.audience.kinds.length && !doc.audience.fields.length;
  const asked = b.four === true && open ? await askFour(d, me, { id: String(r.insertedId), title, womenOnly }) : 0;
  return NextResponse.json({ id: String(r.insertedId), asked });
}
