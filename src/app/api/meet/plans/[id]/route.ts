import { fixProblem, readFix } from "@/lib/fix";
import { asIds } from "@/lib/follows";
import { plansFor, viewerOf } from "@/lib/audience";
import { audienceLabel } from "@/lib/audienceText";
import { publish, roomKey } from "@/lib/liveBus";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { womenOnlyBlock } from "@/lib/womenOnly";
import { venueSpot } from "@/lib/planSpot";
import { cleanId } from "@/lib/ids";
import { notify } from "@/lib/notify";
import { pretty } from "@/lib/categoryLabel";
import { FACE_FIELDS, photoOf } from "@/lib/photos";
import { coverFor } from "@/lib/covers";
import { clashLabel, findClash } from "@/lib/clash";
import { chatModeOf } from "@/lib/planChat";
import { friendsGoingLine } from "@/lib/friends";
import { checkinVerdict, checkinWindow } from "@/lib/checkin";

function whenLabel(d: Date) {
  const day = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(d);
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(d);
  return `${day}, ${time}`;
}

type Plan = Record<string, unknown>;
/** The one place join rules live: GET shows them on the button, POST enforces them. */
function joinBlock(a: Plan, me: { gender?: unknown; genderChangedAt?: unknown }): { code: string; error: string } | null {
  const start = +new Date(a.startAt as string | Date);
  if (start + (Number(a.durationMins) || 60) * 6e4 <= Date.now()) return { code: "ended", error: "This plan has ended" };
  if (start <= Date.now()) return { code: "started", error: "This plan has already started" };
  const no = a.womenOnly ? womenOnlyBlock(me) : null;
  if (no) return { code: "women", error: no };
  const going = ((a.rsvps as { status: string }[]) ?? []).filter((r) => r.status === "in").length;
  const cap = Number(a.capacity) || 0;
  if (cap && going >= cap) return { code: "full", error: "This plan is full" };
  return null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  // not for you, or not there: the answer is the same
  const v = await viewerOf(d, me);
  const a = await d.collection("activities").findOne({ $and: [{ _id: new ObjectId(id) }, plansFor(v, true)] });
  if (!a) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (a.status === "cancelled") return NextResponse.json({ error: "This plan was cancelled" }, { status: 410 });

  const myId = String(me._id);
  const rsvps = (a.rsvps as { userId: string; status: string; checkedInAt?: Date; checkinConfirmed?: boolean }[]) ?? [];
  const goingIds = rsvps.filter((r) => r.status === "in").map((r) => r.userId);
  const isHost = String(a.organizerId ?? "") === myId;
  // nobody blocked either way is shown, though the host still sees guests who blocked them. The count stays true
  const hide = isHost ? new Set((me.blockedIds ?? []).map(String)) : v.ties.hidden;
  const users = await d.collection("users").find({ _id: { $in: asIds(goingIds.map(String).filter((g) => !hide.has(g))) } }).toArray();
  const capacity = (a.capacity as number) ?? 0;
  const host = a.organizerId && ObjectId.isValid(String(a.organizerId))
    ? await d.collection("users").findOne({ _id: new ObjectId(String(a.organizerId)) }, { projection: { ...FACE_FIELDS } })
    : null;
  const group = a.groupId ? await d.collection("groups").findOne({ _id: a.groupId }, { projection: { name: 1 } }) : null;
  const at = venueSpot(a);
  const imIn = rsvps.some((r) => String(r.userId) === myId && r.status === "in");
  const block = imIn ? null : joinBlock(a, me);
  const chatCount = imIn || isHost ? await d.collection("planMessages").countDocuments({ planId: id, system: { $ne: true } }) : 0;
  // another plan of yours at the same time: you have to leave it before you can join this one
  const clash = imIn || block ? null : await findClash(d, myId, new Date(a.startAt as string | Date), Number(a.durationMins) || 60, id);
  // your friends first, then RSVP order so the newest arrival lands at the end of the faces row
  const order = new Map(goingIds.map((g, i) => [String(g), i]));
  const isFriend = (u: { _id: unknown }) => v.ties.friends.has(String(u._id));
  users.sort((x, y) => Number(isFriend(y)) - Number(isFriend(x)) || (order.get(String(x._id)) ?? 0) - (order.get(String(y._id)) ?? 0));

  return NextResponse.json({
    startAt: new Date(a.startAt as string | Date).toISOString(),
    categoryId: String(a.category ?? ""),
    cover: coverFor(a.category as string, (a.coverSeed as string) ?? String(a._id)),
    description: a.description ?? "",
    // only an area's centre when no venue was picked: the page then looks the place up by name
    lat: at?.lat ?? null,
    lng: at?.lng ?? null,
    host: host ? { id: String(host._id), name: host.name as string, photo: photoOf(host) } : null,
    group: group ? { id: String(group._id), name: group.name as string } : null,
    id: String(a._id),
    title: a.title,
    category: pretty(a.category),
    neighborhood: a.neighborhood ?? "Nearby",
    venue: a.venueName ?? "",
    when: whenLabel(new Date(a.startAt as string | Date)),
    durationMins: a.durationMins ?? 60,
    skillLevel: typeof a.skillLevel === "string" ? a.skillLevel : "all levels",
    womenOnly: Boolean(a.womenOnly),
    audience: audienceLabel(a.audience),
    // the public /p link only opens for plans anyone may see
    shareable: !audienceLabel(a.audience) && !a.tableId && !v.privateIds.includes(String(a.organizerId)),
    // one-off plans are saved as "once" by the app and "none" by older data
        recurring: typeof a.recurrence === "string" && !["once", "none"].includes(a.recurrence),
    capacity,
    going: goingIds.length,
    spotsLeft: Math.max(0, capacity - goingIds.length),
    imIn,
    isHost,
    chatMode: chatModeOf(a),
    chatCount,
    // why you can't join, so the button can say so before you tap: "full" | "women" | "started" | "ended" | "clash"
    // "I'm here": open from 30 min before until the end; the host sees who has arrived
    checkin: (() => {
      const mine = rsvps.find((r) => r.userId === myId && r.status === "in");
      const here = rsvps.filter((r) => r.status === "in" && r.checkedInAt);
      return {
        window: checkinWindow(new Date(a.startAt as string | Date), Number(a.durationMins) || 90),
        mine: mine?.checkedInAt ? { at: new Date(mine.checkedInAt).toISOString(), confirmed: Boolean(mine.checkinConfirmed) } : null,
        here: isHost || imIn ? here.length : 0,
        hereIds: isHost ? here.map((r) => String(r.userId)).filter((u) => !hide.has(u)) : [],
      };
    })(),
    joinBlock: block?.code ?? (clash ? "clash" : null),
    ...(block?.code === "women" ? { joinReason: block.error } : {}),
    clash,
    friendsGoing: friendsGoingLine(users.filter(isFriend).map((u) => String(u.name ?? "").split(" ")[0])),
    attendees: users.map((u) => ({
      id: String(u._id),
      name: u.name as string,
      photo: photoOf(u),
      friend: isFriend(u),
    })),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const body = await req.json().catch(() => ({}));
  const { action } = body as { action?: string };
  const d = await getDb();
  const myId = String(me._id);

  if (action === "checkin") {
    const plan = await d.collection("activities").findOne({ _id: new ObjectId(id) });
    if (!plan) return NextResponse.json({ error: "This plan was cancelled" }, { status: 404 });
    if (plan.status === "cancelled") return NextResponse.json({ error: "This plan was cancelled" }, { status: 410 });
    const mine = ((plan.rsvps as { userId: string; status: string }[]) ?? []).find((r) => r.userId === myId && r.status === "in");
    if (!mine) return NextResponse.json({ error: "Join the plan first" }, { status: 403 });
    const win = checkinWindow(new Date(plan.startAt as string | Date), Number(plan.durationMins) || 90);
    if (win !== "open") return NextResponse.json({ error: win === "early" ? "Check-in opens 30 minutes before the start" : "This plan has ended" }, { status: 409 });
    const venue = venueSpot(plan);
    const fix = readFix(body);
    const bad = fix && fixProblem(fix);
    if (bad === "fake") return NextResponse.json({ error: "That doesn't look like your real location. Turn off any fake location app and try again.", code: "fake" }, { status: 403 });
    const you = bad ? null : fix; // only a rough idea of where you are: checked in, but not confirmed
    const v = checkinVerdict(venue, you);
    if (!v.ok) return NextResponse.json({ error: `You look about ${v.km} km from the venue. Check in when you get there.`, code: "far", km: v.km }, { status: 409 });
    const at = new Date();
    await d.collection("activities").updateOne(
      { _id: plan._id, "rsvps.userId": myId },
      { $set: { "rsvps.$.checkedInAt": at, "rsvps.$.checkinConfirmed": v.confirmed } },
    );
    return NextResponse.json({ ok: true, at: at.toISOString(), confirmed: v.confirmed });
  }

  if (action === "cancel") {
    const plan = await d.collection("activities").findOne({ _id: new ObjectId(id) });
    if (!plan) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (String(plan.organizerId ?? "") !== myId) return NextResponse.json({ error: "Only the host can cancel this plan" }, { status: 403 });
    if (plan.status === "cancelled") return NextResponse.json({ ok: true });
    if (+new Date(plan.startAt as string | Date) + (Number(plan.durationMins) || 60) * 6e4 <= Date.now()) return NextResponse.json({ error: "This plan has already ended" }, { status: 409 });
    // the status is part of the filter, so two taps cancel once and tell people once
    const r = await d.collection("activities").updateOne({ _id: plan._id, organizerId: { $in: [myId, new ObjectId(myId)] }, status: { $ne: "cancelled" } }, { $set: { status: "cancelled", cancelledAt: new Date() } });
    if (r.modifiedCount) {
      const going = ((plan.rsvps as { userId: string; status: string }[]) ?? []).filter((x) => x.status === "in" && String(x.userId) !== myId);
      await Promise.all(going.map((x) => notify(String(x.userId), "plan-cancelled", `${plan.title} was cancelled by the host`, `/meet/plans/${id}`, me._id)));
      await d.collection("planMessages").insertOne({ planId: id, system: true, text: "The host cancelled this plan", createdAt: new Date() });
      publish(roomKey(id));
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "out") {
    const plan = await d.collection("activities").findOne({ _id: new ObjectId(id) }, { projection: { startAt: 1, durationMins: 1 } });
    // once it's over, who went is a record
    if (plan && +new Date(plan.startAt as string | Date) + (Number(plan.durationMins) || 60) * 6e4 <= Date.now()) return NextResponse.json({ error: "This plan has ended" }, { status: 409 });
    await d.collection("activities").updateOne({ _id: new ObjectId(id) }, { $pull: { rsvps: { userId: myId } } } as never);
    return NextResponse.json({ imIn: false });
  }
  // default: join
  const plan = await d.collection("activities").findOne({ _id: new ObjectId(id) });
  if (!plan) return NextResponse.json({ error: "This plan was cancelled" }, { status: 404 });
  if (plan.status === "cancelled") return NextResponse.json({ error: "This plan was cancelled" }, { status: 410 });
  const rsvps = (plan.rsvps as { userId: string; status: string }[]) ?? [];
  if (rsvps.some((r) => r.userId === myId && r.status === "in")) return NextResponse.json({ imIn: true });
  if (plan.tableId) return NextResponse.json({ error: "Saturday Tables are seated by the draw" }, { status: 403 });
  if (!(await d.collection("activities").findOne({ $and: [{ _id: plan._id }, plansFor(await viewerOf(d, me))] }, { projection: { _id: 1 } }))) return NextResponse.json({ error: "This plan isn't open to you" }, { status: 403 });
  const block = joinBlock(plan, me);
  if (block) return NextResponse.json({ error: block.error, code: block.code }, { status: 409 });
  const clash = await findClash(d, myId, new Date(plan.startAt as string | Date), Number(plan.durationMins) || 60, id);
  if (clash) {
    return NextResponse.json(
      { error: `You're already going to ${clashLabel(clash)} at that time. Leave it first.`, code: "clash", clash },
      { status: 409 },
    );
  }
  // The capacity check is repeated in the filter so two last-second joins can't both get the final spot.
  const cap = Number(plan.capacity) || 0;
  const r = await d.collection("activities").updateOne(
    { _id: plan._id, status: { $ne: "cancelled" }, ...(cap ? { [`rsvps.${cap - 1}`]: { $exists: false } } : {}) },
    [{ $set: { rsvps: { $concatArrays: [{ $filter: { input: "$rsvps", cond: { $ne: ["$$this.userId", myId] } } }, [{ userId: myId, status: "in", at: "$$NOW" }]] } } }],
  );
  if (!r.modifiedCount) return NextResponse.json({ error: "This plan just filled up", code: "full" }, { status: 409 });
  if (plan.organizerId) await notify(String(plan.organizerId), "rsvp", `${me.name} is going to ${plan.title}`, `/meet/plans/${id}`, me._id);
  return NextResponse.json({ imIn: true });
}
