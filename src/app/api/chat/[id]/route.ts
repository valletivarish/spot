import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { portraitFor } from "@/lib/photos";
import { hiddenFor } from "@/lib/dating";
import { convoKey, publish } from "@/lib/liveBus";
import { callState } from "@/lib/calls";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });

  const d = await getDb();
  const convo = await d.collection("convos").findOne({ _id: new ObjectId(id) });
  if (!convo) return NextResponse.json({ error: "not found" }, { status: 404 });
  const myId = String(me._id);
  if (!(convo.members as string[]).includes(myId)) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const otherId = (convo.members as string[]).find((m) => m !== myId)!;
  if ((await hiddenFor(d, me)).has(otherId)) return NextResponse.json({ error: "blocked" }, { status: 403 });
  const other = await d.collection("users").findOne({ _id: new ObjectId(otherId) });
  const messages = await d.collection("messages").find({ convoId: id }).sort({ createdAt: 1 }).limit(300).toArray();
  const [mine, theirs] = await Promise.all([
    d.collection("messages").countDocuments({ convoId: id, fromId: myId }),
    d.collection("messages").countDocuments({ convoId: id, fromId: otherId }),
  ]);

  return NextResponse.json({
    meId: myId,
    kind: convo.kind,
    closed: Boolean(convo.closed),
    call: callState(mine, theirs, Boolean(convo.closed)),
    // the match's own opener, offered as a first line in a new dating chat
    opener: convo.kind === "dating" ? ((other?.openingQuestion as string | undefined) ?? "") : "",
    other: {
      id: otherId,
      name: other?.name ?? "Someone",
      neighborhood: other?.neighborhood ?? "",
      photo: portraitFor(other?.avatarSeed ?? otherId, other?.gender as string),
    },
    messages: messages.map((m) => ({ id: String(m._id), fromId: m.fromId, text: m.text, createdAt: m.createdAt, ...(m.date ? { date: m.date } : {}), ...(m.call ? { call: m.call } : {}) })),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const { text } = await req.json().catch(() => ({}));
  if (!text || !String(text).trim()) return NextResponse.json({ error: "empty" }, { status: 400 });

  const d = await getDb();
  const convo = await d.collection("convos").findOne({ _id: new ObjectId(id) });
  if (!convo) return NextResponse.json({ error: "not found" }, { status: 404 });
  const myId = String(me._id);
  if (!(convo.members as string[]).includes(myId)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const otherId = (convo.members as string[]).find((m) => m !== myId)!;
  if ((await hiddenFor(d, me)).has(otherId)) return NextResponse.json({ error: "blocked" }, { status: 403 });
  if (convo.closed) return NextResponse.json({ error: "closed" }, { status: 409 });

  const now = new Date();
  const clean = String(text).trim().slice(0, 2000);
  const r = await d.collection("messages").insertOne({ convoId: id, fromId: myId, text: clean, createdAt: now });
  await d.collection("convos").updateOne({ _id: new ObjectId(id) }, { $set: { lastMessageAt: now, lastText: clean, lastFrom: myId } });
  publish(convoKey(id));
  return NextResponse.json({ id: String(r.insertedId), fromId: myId, text: clean, createdAt: now });
}
