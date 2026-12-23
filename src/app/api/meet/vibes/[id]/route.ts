import { NextResponse } from "next/server";
import { hiddenFor } from "@/lib/dating";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { portraitFor } from "@/lib/photos";
import { facesFor, prettyTopic } from "../faces";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const vibe = await d.collection("vibes").findOne({ _id: new ObjectId(id) });
  if (!vibe) return NextResponse.json({ error: "not found" }, { status: 404 });

  const hidden = await hiddenFor(d, me);
  const msgs = (await d.collection("vibeMessages").find({ vibeId: id }).sort({ createdAt: 1 }).limit(200).toArray()).filter((m) => !hidden.has(String(m.fromId)));
  const ids = [...new Set(msgs.map((m) => String(m.fromId)))];
  const users = await d.collection("users").find({ _id: { $in: ids.map((x) => new ObjectId(x)) } }).toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  const participants = (vibe.participants as unknown[]) ?? [];
  const [faces] = await facesFor([participants.filter((p) => String(p) !== String(me._id))], 5);

  return NextResponse.json({
    meId: String(me._id),
    title: vibe.title,
    topic: prettyTopic(vibe.topic),
    neighborhood: vibe.neighborhood ?? "",
    live: participants.length,
    faces,
    messages: msgs.map((m) => {
      const u = byId.get(String(m.fromId));
      return {
        id: String(m._id),
        fromId: String(m.fromId),
        name: u?.name ?? "Someone",
        photo: portraitFor(u?.avatarSeed ?? String(m.fromId), u?.gender as string),
        text: m.text,
      };
    }),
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
  const myId = String(me._id);
  if (!(await d.collection("vibes").findOne({ _id: new ObjectId(id), active: { $ne: false } }, { projection: { _id: 1 } }))) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (await d.collection("vibeMessages").findOne({ vibeId: id, fromId: myId, createdAt: { $gte: new Date(Date.now() - 1500) } }, { projection: { _id: 1 } }))
    return NextResponse.json({ error: "slow down" }, { status: 429 });
  const now = new Date();
  const r = await d.collection("vibeMessages").insertOne({ vibeId: id, fromId: myId, text: String(text).trim().slice(0, 600), createdAt: now });
  await d.collection("vibes").updateOne({ _id: new ObjectId(id) }, { $addToSet: { participants: myId } } as never);
  return NextResponse.json({ id: String(r.insertedId) });
}
