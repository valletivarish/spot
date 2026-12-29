import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { convoKey, publish } from "@/lib/liveBus";
import { convoFor, typedCounts } from "@/lib/chatAccess";
import { callState, fmtCall, isSignal, MAX_CALL_SECS } from "@/lib/calls";

// Hanging up always goes through, so nobody is left ringing; everything else needs calls unlocked.
const ALWAYS = new Set(["end", "decline", "busy"]);

/**
 * Pass one call signal to the other person in the chat (ring, accept, offer, ice...).
 * The server never sees audio or video: it only relays the handshake, and only once
 * both people have talked enough for calls to unlock. It times the call itself
 * (from accept to end), so a call log in the thread is always a call that happened.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id) ?? "";
  const d = await getDb();
  const ctx = await convoFor(d, me, id);
  if ("status" in ctx) return NextResponse.json({ error: "not allowed" }, { status: ctx.status });
  const { convo, myId, otherId } = ctx;

  const raw = await req.text();
  if (raw.length > 20000) return NextResponse.json({ error: "too big" }, { status: 413 });
  const b = (() => {
    try {
      return JSON.parse(raw) as { type?: unknown; data?: unknown; video?: unknown };
    } catch {
      return {};
    }
  })();
  if (!isSignal(b.type)) return NextResponse.json({ error: "bad signal" }, { status: 400 });
  const video = b.video !== false;
  const _id = new ObjectId(id);

  if (!ALWAYS.has(b.type)) {
    const { mine, theirs } = await typedCounts(d, id, myId, otherId);
    if (!callState(mine, theirs, Boolean(convo.closed)).unlocked) return NextResponse.json({ error: "Calls aren't unlocked in this chat yet" }, { status: 409 });
  }

  // a call nobody picked up leaves "Missed call" in the thread, once per ring: whoever clears the ring (findOneAndUpdate) is the one who logs it
  const missed = async (ring: { from?: string; video?: boolean } | undefined) => {
    if (!ring?.from) return;
    const now = new Date();
    const text = "Missed call";
    await d.collection("messages").insertOne({ convoId: id, fromId: ring.from, text, call: { secs: 0, video: ring.video !== false, missed: true }, createdAt: now });
    await d.collection("convos").updateOne({ _id }, { $set: { lastMessageAt: now, lastText: text, lastFrom: ring.from } });
    publish(convoKey(id));
  };

  // a new ring clears any call left over from a page that closed mid-call (and a ring nobody answered is a missed call)
  if (b.type === "ring") {
    const before = await d.collection("convos").findOneAndUpdate({ _id }, { $unset: { callLive: "" }, $set: { callRing: { from: myId, at: new Date(), video } } });
    const old = before?.callRing as { from?: string; at?: Date; video?: boolean } | undefined;
    if (old && Date.now() - new Date(old.at ?? 0).getTime() > 20_000) await missed(old);
  }
  // the caller hangs up before an answer, or the other person declines or is busy: the ring ends unanswered
  if (b.type === "end" || b.type === "decline" || b.type === "busy") {
    const ringer = b.type === "end" ? myId : otherId;
    const gone = await d.collection("convos").findOneAndUpdate({ _id, "callRing.from": ringer }, { $unset: { callRing: "" } });
    await missed(gone?.callRing as { from?: string; video?: boolean } | undefined);
  }
  // the person being called picks up: the call starts now, but only if the other person rang in the last minute
  if (b.type === "accept") {
    const r = await d.collection("convos").updateOne(
      { _id, "callRing.from": otherId, "callRing.at": { $gte: new Date(Date.now() - 60_000) } },
      { $set: { callLive: { startedAt: new Date(), video } }, $unset: { callRing: "" } },
    );
    if (!r.modifiedCount) return NextResponse.json({ error: "No call to answer" }, { status: 409 });
  }

  // whoever hangs up first logs the call once, with the time the server measured
  if (b.type === "end") {
    const live = await d.collection("convos").findOneAndUpdate({ _id, callLive: { $exists: true } }, { $unset: { callLive: "" } });
    const started = live?.callLive as { startedAt?: Date; video?: boolean } | undefined;
    if (started?.startedAt) {
      const now = new Date();
      const secs = Math.min(MAX_CALL_SECS, Math.max(1, Math.round((now.getTime() - new Date(started.startedAt).getTime()) / 1000)));
      const text = `${started.video === false ? "Voice" : "Video"} call · ${fmtCall(secs)}`;
      await d.collection("messages").insertOne({ convoId: id, fromId: myId, text, call: { secs, video: started.video !== false }, createdAt: now });
      await d.collection("convos").updateOne({ _id }, { $set: { lastMessageAt: now, lastText: text, lastFrom: myId } });
      publish(convoKey(id));
    }
  }

  publish(convoKey(id), { to: otherId, from: myId, type: b.type, data: b.data ?? null, video });
  return NextResponse.json({ ok: true });
}
