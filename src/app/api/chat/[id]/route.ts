import { sharedFilms } from "@/lib/films";
import { claimSend, gateFor } from "@/lib/chatRequests";
import { REQUEST_MAX } from "@/lib/gate";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { allow } from "@/lib/rateLimit";
import { cleanId } from "@/lib/ids";
import { datingPhotoOf, photoOf } from "@/lib/photos";
import { hiddenFor } from "@/lib/dating";
import { eveningVenues, sideOf } from "@/lib/dateVenues";
import { eveningById } from "@/lib/evenings";
import { threeView } from "@/lib/firstThree";
import { convoKey, publish } from "@/lib/liveBus";
import { callState } from "@/lib/calls";
import { convoFor, typedCounts } from "@/lib/chatAccess";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });

  const d = await getDb();
  const convo = await d.collection("convos").findOne({ _id: new ObjectId(id) });
  if (!convo) return NextResponse.json({ error: "not found" }, { status: 404 });
  const myId = String(me._id);
  if (!(convo.members as string[]).includes(myId)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const otherId = (convo.members as string[]).find((m) => m !== myId)!;
  if ((await hiddenFor(d, me)).has(otherId)) return NextResponse.json({ error: "blocked" }, { status: 403 });
  const other = await d.collection("users").findOne({ _id: new ObjectId(otherId) });
  // the newest 300, oldest first: sorting the other way would freeze a long chat at its first 300
  const messages = (await d.collection("messages").find({ convoId: id }).sort({ createdAt: -1 }).limit(300).toArray()).reverse();
  const { mine, theirs } = await typedCounts(d, id, myId, otherId);
  // a dating chat ends when either person leaves Dating: history stays readable, nothing new goes through
  // a person who deleted their account leaves the thread behind, closed
  const closed = Boolean(convo.closed) || !other || (convo.kind === "dating" && (!me.datingJoinedAt || !other?.datingJoinedAt));

  // a new match starts from the evening they said yes to, and three questions you both answer
  const dating = convo.kind === "dating" && !closed && other;
  const match = dating && !messages.some((m) => m.date) ? await d.collection("datingMatches").findOne({ pair: [myId, otherId].sort() }) : null;
  const evening = match?.evening ? eveningById(match.evening, sideOf(me), sideOf(other!), await eveningVenues(d, me.city)) : null;

  return NextResponse.json({
    meId: myId,
    kind: convo.kind,
    closed,
    evening: evening ? { ...evening, both: Boolean(match!.both) } : null,
    three: dating ? threeView(id, convo.three, myId, otherId) : null,
    deleted: !other || Boolean(convo.deleted),
    gate: await gateFor(d, me, convo),
    call: callState(mine, theirs, closed),
    // the match's own opener, offered as a first line in a new dating chat
    opener: convo.kind === "dating" ? ((other?.openingQuestion as string | undefined) ?? "") : "",
    // a film you'd both watch again is something to say first, in either world
    film: sharedFilms(me.films, other?.films)[0] ?? null,
    other: {
      id: otherId,
      name: other ? (other.name ?? "Someone") : "Deleted account",
      ...(other ? {} : { deleted: true }),
      neighborhood: other?.neighborhood ?? "",
      photo: convo.kind === "dating" ? datingPhotoOf(other) : photoOf(other),
    },
    messages: messages.map((m) => ({ id: String(m._id), fromId: m.fromId, text: m.text, createdAt: m.createdAt, ...(m.date ? { date: m.date } : {}), ...(m.call ? { call: m.call } : {}) })),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const { text } = await req.json().catch(() => ({}));
  if (!text || !String(text).trim()) return NextResponse.json({ error: "empty" }, { status: 400 });

  const d = await getDb();
  const ctx = await convoFor(d, me, id);
  if ("status" in ctx) return NextResponse.json({ error: "not allowed" }, { status: ctx.status });
  const { convo, myId, otherId } = ctx;
  if (convo.closed) return NextResponse.json({ error: "closed" }, { status: 409 });
  if (!(await allow(d, `msg:${myId}`, 60, 60))) return NextResponse.json({ error: "slow", message: "You're going a bit fast. Try again in a moment." }, { status: 429 });

  const now = new Date();
  const gate = await gateFor(d, me, convo);
  const clean = String(text).trim().slice(0, gate === "new" ? REQUEST_MAX : 2000);
  const no = await claimSend(d, me, convo, gate, otherId);
  if (no) return NextResponse.json({ error: "request", message: no }, { status: 409 });
  const r = await d.collection("messages").insertOne({ convoId: id, fromId: myId, text: clean, createdAt: now });
  await d.collection("convos").updateOne({ _id: new ObjectId(id) }, { $set: { lastMessageAt: now, lastText: clean, lastFrom: myId } });
  publish(convoKey(id));
  return NextResponse.json({ id: String(r.insertedId), fromId: myId, text: clean, createdAt: now });
}
