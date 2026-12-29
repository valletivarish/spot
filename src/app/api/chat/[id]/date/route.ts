import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { allow, tooMany } from "@/lib/rateLimit";
import { cleanId } from "@/lib/ids";
import { businessPhotoFor } from "@/lib/covers";
import { convoKey, publish } from "@/lib/liveBus";
import { areaFor, isJunkName } from "@/lib/dating";
import { convoFor } from "@/lib/chatAccess";

// Plan a date inside a dating chat: an invite is a chat message carrying a `date`
// (place + time + status). The other person accepts or can't make it; a new invite
// replaces any earlier one still waiting.

const DATE_TYPES = ["cafe", "restaurant", "pub", "dessert", "bakery", "fine_dining", "juice_tea", "icecream", "qsr"];
const DAY = 86_400_000;

async function load(id: string) {
  const me = await getCurrentUser();
  if (!me?._id) return { err: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  if (!ObjectId.isValid(id)) return { err: NextResponse.json({ error: "bad id" }, { status: 400 }) };
  const db = await getDb();
  // same gate as the chat itself: a member, nobody blocked, and both still in Dating
  const r = await convoFor(db, me, id);
  if (!("convo" in r) || !r.convo) return { err: NextResponse.json({ error: r.status === 404 ? "not found" : "forbidden" }, { status: r.status ?? 403 }) };
  const { convo, myId } = r;
  if (convo.kind !== "dating") return { err: NextResponse.json({ error: "dating only" }, { status: 400 }) };
  return { me, myId, db, convo };
}

/** Spot venues that suit a date, in my city, my neighbourhood first. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = cleanId((await params).id) ?? "";
  const ctx = await load(id);
  if ("err" in ctx) return ctx.err;
  const { me, db } = ctx;
  const biz = await db
    .collection("businesses")
    .find({ status: "approved", city: me.city, bizType: { $in: DATE_TYPES } })
    .limit(30)
    .toArray();
  const venues = biz
    .filter((b) => !isJunkName(String(b.name ?? "")))
    .sort((a, b) => Number(b.neighborhood === me.neighborhood) - Number(a.neighborhood === me.neighborhood))
    .map((b) => ({
      businessId: String(b._id),
      name: b.name as string,
      area: areaFor(b.name as string, b.neighborhood as string),
      kind: b.bizType as string,
      photo: businessPhotoFor(b.bizType as string, (b.photoSeed as string) ?? String(b._id), 480),
    }));
  return NextResponse.json({ venues });
}

const when = (at: Date) =>
  at.toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** Send an invite: { place: { businessId } | { name, area }, at } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = cleanId((await params).id) ?? "";
  const ctx = await load(id);
  if ("err" in ctx) return ctx.err;
  const { myId, db, convo } = ctx;
  if (convo.closed) return NextResponse.json({ error: "closed" }, { status: 409 });
  const body = await req.json().catch(() => ({}));

  const at = new Date(body?.at);
  if (isNaN(+at) || +at < Date.now() - 5 * 60_000 || +at > Date.now() + 60 * DAY)
    return NextResponse.json({ error: "Pick a time in the next two months" }, { status: 400 });

  let place: { name: string; area: string; businessId?: string; photo?: string };
  const rawBid = body?.place?.businessId;
  if (rawBid) {
    const bid = cleanId(rawBid);
    if (!bid) return NextResponse.json({ error: "bad place" }, { status: 400 });
    const b = await db.collection("businesses").findOne({ _id: new ObjectId(bid), status: "approved" });
    if (!b) return NextResponse.json({ error: "bad place" }, { status: 400 });
    place = {
      businessId: bid,
      name: b.name,
      area: areaFor(b.name, b.neighborhood),
      photo: businessPhotoFor(b.bizType, b.photoSeed ?? bid, 720),
    };
  } else {
    const name = String(body?.place?.name ?? "").trim().slice(0, 80);
    if (!name) return NextResponse.json({ error: "Pick a place" }, { status: 400 });
    place = { name, area: areaFor(name, String(body?.place?.area ?? "").trim().slice(0, 80)) };
  }

  if (!(await allow(db, `msg:${myId}`, 60, 60))) return tooMany();
  const now = new Date();
  // an earlier invite still waiting is replaced by this one
  await db.collection("messages").updateMany({ convoId: id, "date.status": "pending" }, { $set: { "date.status": "replaced" } });
  const text = `Date invite: ${place.name}, ${when(at)}`;
  const date = { place, at, status: "pending" as const };
  const r = await db.collection("messages").insertOne({ convoId: id, fromId: myId, text, date, createdAt: now });
  await db.collection("convos").updateOne({ _id: new ObjectId(id) }, { $set: { lastMessageAt: now, lastText: text, lastFrom: myId } });
  publish(convoKey(id));
  return NextResponse.json({ id: String(r.insertedId), fromId: myId, text, date, createdAt: now });
}

/** Answer an invite: { messageId, action: "accept" | "decline" }. Only the invitee can answer. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = cleanId((await params).id) ?? "";
  const ctx = await load(id);
  if ("err" in ctx) return ctx.err;
  const { myId, db } = ctx;
  const { messageId, action } = await req.json().catch(() => ({}));
  if (!ObjectId.isValid(messageId) || !["accept", "decline"].includes(action))
    return NextResponse.json({ error: "bad request" }, { status: 400 });

  const status = action === "accept" ? "accepted" : "declined";
  const r = await db
    .collection("messages")
    .findOneAndUpdate(
      { _id: new ObjectId(messageId), convoId: id, fromId: { $ne: myId }, "date.status": "pending" },
      { $set: { "date.status": status, "date.answeredAt": new Date() } },
      { returnDocument: "after" }
    );
  if (!r) return NextResponse.json({ error: "This invite has already been answered" }, { status: 409 });
  const now = new Date();
  const lastText = status === "accepted" ? `It's a date: ${r.date.place.name}` : "Can't make that one";
  await db.collection("convos").updateOne({ _id: new ObjectId(id) }, { $set: { lastMessageAt: now, lastText, lastFrom: myId } });
  publish(convoKey(id));
  return NextResponse.json({ id: messageId, date: r.date });
}
