import { NextResponse } from "next/server";
import { ObjectId, type Db } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { allow, tooMany } from "@/lib/rateLimit";
import { cleanId } from "@/lib/ids";
import { FACE_FIELDS, photoOf } from "@/lib/photos";
import { coverFor } from "@/lib/covers";
import { hiddenFor } from "@/lib/dating";
import { notify } from "@/lib/notify";
import { publish, roomKey } from "@/lib/liveBus";
import { CHAT_MODES, canPost, chatModeOf, visibleTo, type ChatMode } from "@/lib/planChat";

type Me = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** The plan, if you're allowed in its chat: you're going, or you're the host. */
async function access(d: Db, id: string, me: Me) {
  if (!ObjectId.isValid(id)) return { error: NextResponse.json({ error: "bad id" }, { status: 400 }) };
  const plan = await d.collection("activities").findOne({ _id: new ObjectId(id) });
  if (!plan) return { error: NextResponse.json({ error: "This plan was cancelled" }, { status: 404 }) };
  const myId = String(me._id);
  const isHost = String(plan.organizerId) === myId;
  const going = ((plan.rsvps as { userId: string; status: string }[]) ?? []).filter((r) => r.status === "in").map((r) => String(r.userId));
  if (!isHost && !going.includes(myId)) {
    return { error: NextResponse.json({ error: "Join the plan to see its chat", code: "not-going" }, { status: 403 }) };
  }
  const silenced = ((plan.chatSilenced as string[]) ?? []).map(String);
  // people who were going can still read a cancelled plan's chat, but nobody adds to it
  const cancelled = plan.status === "cancelled";
  return { plan, isHost, going, mode: chatModeOf(plan), silenced, cancelled, mayPost: !cancelled && canPost(chatModeOf(plan), isHost) && !silenced.includes(myId) };
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id) ?? "";
  const d = await getDb();
  const a = await access(d, id, me);
  if ("error" in a) return a.error;
  const { plan, isHost, going, mode, silenced, mayPost, cancelled } = a;
  const myId = String(me._id);

  const hidden = await hiddenFor(d, me);
  const muted = new Set((await d.collection("planMutes").find({ planId: id, userId: myId }).toArray()).map((m) => String(m.mutedId)));
  // the newest 300, oldest first: sorting the other way would freeze a long chat at its first 300
  const msgs = (await d.collection("planMessages").find({ planId: id }).sort({ createdAt: -1 }).limit(300).toArray()).reverse().filter((m) =>
    visibleTo(m as never, myId, isHost, muted, hidden),
  );
  const ids = [...new Set([...msgs.map((m) => String(m.fromId)), ...going.slice(0, 6), ...muted, ...silenced])].filter((x) => ObjectId.isValid(x));
  const users = await d
    .collection("users")
    .find({ _id: { $in: ids.map((x) => new ObjectId(x)) } }, { projection: { ...FACE_FIELDS } })
    .toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const photo = (uid: string) => {
    const u = byId.get(uid);
    return photoOf(u);
  };
  const hostId = String(plan.organizerId ?? "");

  return NextResponse.json({
    meId: String(me._id),
    isHost,
    mode,
    canPost: mayPost,
    silencedMe: silenced.includes(myId),
    muted: [...muted].map((u) => ({ id: u, name: ((byId.get(u)?.name as string) ?? "Someone").split(" ")[0] })),
    silenced: isHost ? silenced.map((u) => ({ id: u, name: ((byId.get(u)?.name as string) ?? "Someone").split(" ")[0] })) : [],
    womenOnly: Boolean(plan.womenOnly),
    plan: {
      id,
      cancelled,
      title: plan.title as string,
      startAt: new Date(plan.startAt as string | Date).toISOString(),
      durationMins: (plan.durationMins as number) ?? 60,
      cover: coverFor(plan.category as string, (plan.coverSeed as string) ?? id),
      going: going.length,
      faces: going.filter((g) => !hidden.has(g)).slice(0, 6).map(photo),
    },
    messages: msgs.map((m) => {
      const from = String(m.fromId ?? "");
      return {
        id: String(m._id),
        fromId: from,
        system: Boolean(m.system),
        name: m.system ? "" : ((byId.get(from)?.name as string) ?? "Someone"),
        photo: m.system ? "" : photo(from),
        host: from === hostId,
        removed: Boolean(m.removed),
        flagged: isHost && Boolean(m.hidden),
        text: m.removed ? "" : (m.text as string),
        createdAt: new Date(m.createdAt as Date).toISOString(),
      };
    }),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id) ?? "";
  const { text } = await req.json().catch(() => ({}));
  const clean = String(text ?? "").trim().slice(0, 1000);
  if (!clean) return NextResponse.json({ error: "Write something first" }, { status: 400 });
  const d = await getDb();
  const a = await access(d, id, me);
  if ("error" in a) return a.error;
  if (a.cancelled) return NextResponse.json({ error: "This plan was cancelled", code: "cancelled" }, { status: 410 });
  if (!a.mayPost) {
    const error = a.silenced.includes(String(me._id)) ? "The host stopped you posting here" : a.mode === "off" ? "The host turned this chat off" : "Only the host can post here";
    return NextResponse.json({ error, code: a.mode }, { status: 403 });
  }
  if (!(await allow(d, `plan-msg:${me._id}`, 60, 60))) return tooMany();
  const now = new Date();
  const r = await d.collection("planMessages").insertOne({ planId: id, fromId: String(me._id), text: clean, createdAt: now });
  await d.collection("activities").updateOne({ _id: a.plan._id }, { $set: { chatLastAt: now } });
  publish(roomKey(id));
  // An announcement from the host reaches everyone going; regular chatter stays in the chat.
  if (a.isHost && a.mode === "host") {
    await Promise.all(a.going.map((g) => notify(g, "plan-chat", `${me.name} posted in ${a.plan.title}`, `/plan-chat/${id}`, me._id)));
  }
  return NextResponse.json({ id: String(r.insertedId), createdAt: now.toISOString() });
}

/** Host only: choose who can post. Leaves a small note in the chat so nobody is surprised. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id) ?? "";
  const { mode } = (await req.json().catch(() => ({}))) as { mode?: ChatMode };
  if (!mode || !CHAT_MODES.includes(mode)) return NextResponse.json({ error: "Pick a chat setting" }, { status: 400 });
  const d = await getDb();
  const a = await access(d, id, me);
  if ("error" in a) return a.error;
  if (!a.isHost) return NextResponse.json({ error: "Only the host can change this" }, { status: 403 });
  if (a.cancelled) return NextResponse.json({ error: "This plan was cancelled", code: "cancelled" }, { status: 410 });
  if (a.mode !== mode) {
    await d.collection("activities").updateOne({ _id: a.plan._id }, { $set: { chatMode: mode } });
    const first = String(me.name ?? "The host").split(" ")[0];
    const note = mode === "off" ? `${first} turned the chat off` : mode === "host" ? `${first} made this chat announcements only` : `${first} opened the chat to everyone`;
    await d.collection("planMessages").insertOne({ planId: id, system: true, text: note, createdAt: new Date() });
    publish(roomKey(id));
  }
  return NextResponse.json({ mode });
}
