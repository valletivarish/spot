import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { convoKey, publish } from "@/lib/liveBus";
import { convoFor } from "@/lib/chatAccess";
import { callState, fmtCall, isSignal } from "@/lib/calls";

/**
 * Pass one call signal to the other person in the chat (ring, accept, offer, ice...).
 * The server never sees audio or video: it only relays the handshake, and only once
 * both people have talked enough for calls to unlock.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const d = await getDb();
  const ctx = await convoFor(d, me, id);
  if ("status" in ctx) return NextResponse.json({ error: "not allowed" }, { status: ctx.status });
  const { convo, myId, otherId } = ctx;

  const raw = await req.text();
  if (raw.length > 20000) return NextResponse.json({ error: "too big" }, { status: 413 });
  const b = (() => {
    try {
      return JSON.parse(raw) as { type?: unknown; data?: unknown; video?: unknown; secs?: unknown };
    } catch {
      return {};
    }
  })();
  if (!isSignal(b.type)) return NextResponse.json({ error: "bad signal" }, { status: 400 });

  if (b.type === "ring") {
    const [mine, theirs] = await Promise.all([
      d.collection("messages").countDocuments({ convoId: id, fromId: myId }),
      d.collection("messages").countDocuments({ convoId: id, fromId: otherId }),
    ]);
    if (!callState(mine, theirs, Boolean(convo.closed)).unlocked) return NextResponse.json({ error: "Calls aren't unlocked in this chat yet" }, { status: 409 });
  }

  // the caller logs a finished call in the thread, so both see it happened and how long
  const secs = Number(b.secs);
  if (b.type === "end" && Number.isFinite(secs) && secs > 0) {
    const now = new Date();
    const text = `${b.video === false ? "Voice" : "Video"} call · ${fmtCall(secs)}`;
    await d.collection("messages").insertOne({ convoId: id, fromId: myId, text, call: { secs: Math.round(secs), video: b.video !== false }, createdAt: now });
    await d.collection("convos").updateOne({ _id: new ObjectId(id) }, { $set: { lastMessageAt: now, lastText: text, lastFrom: myId } });
    publish(convoKey(id));
  }

  publish(convoKey(id), { to: otherId, from: myId, type: b.type, data: b.data ?? null, video: b.video !== false });
  return NextResponse.json({ ok: true });
}
