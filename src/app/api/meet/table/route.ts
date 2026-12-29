import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { womenOnlyBlock } from "@/lib/womenOnly";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { isDemoSeed, photoOf } from "@/lib/photos";
import { isNewcomer } from "@/lib/newcomer";
import { clashLabel, findClash } from "@/lib/clash";
import { TABLE_CITIES, TABLE_MINS, cleanAnswer, clueFor, isPref, phaseAt, questionFor, roundAt, type Phase } from "@/lib/table";
import { comingTo, ensureDraw, ensureReveal, plan, signups, tables, type Table } from "@/lib/tableDraw";

const LABEL = new Map((DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label]));
const label = (id: string) => LABEL.get(id) ?? id;
const DEV = process.env.NODE_ENV !== "production";
const first = (n: unknown) => String(n ?? "Someone").split(" ")[0];

/** What this person may know about this week's table right now. Names, faces and the place stay on the server until the reveal. */
export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const city = me.city ?? "";
  if (!TABLE_CITIES.includes(city)) return NextResponse.json({ available: false, city });
  const d = await getDb();
  const now = new Date();
  const round = roundAt(now);
  const asked = new URL(req.url).searchParams.get("preview");
  // developers can look ahead; nothing is saved
  const preview = DEV && (asked === "drawn" || asked === "revealed") ? asked : null;
  if (!preview) {
    await ensureDraw(d, city, round, now);
    await ensureReveal(d, city, round, now);
  }
  const phase: Phase = preview ?? phaseAt(round, now);
  const myId = String(me._id);
  const mine = await signups(d).findOne({ _id: `${round.key}:${myId}` });

  let seat: Pick<Table, "memberIds" | "womenOnly" | "venue" | "cancelledAt"> & { planId?: ObjectId } | null = null;
  if (mine && preview) {
    const t = (await plan(d, city, round)).tables.find((x) => x.ids.includes(myId));
    seat = t ? { memberIds: t.ids, womenOnly: t.womenOnly, venue: t.venue } : null;
  } else if (mine && phase !== "open") seat = await tables(d).findOne({ round: round.key, city, memberIds: myId });

  // already busy then? Say so before they write an answer
  const clash = !mine && phase === "open" ? await findClash(d, myId, round.startsAt, TABLE_MINS) : null;

  return NextResponse.json({
    available: true,
    clash: clash ? { id: clash.id, label: clashLabel(clash) } : null,
    city,
    phase,
    preview: Boolean(preview),
    dev: DEV,
    startsAt: round.startsAt,
    question: questionFor(round.key),
    count: (await comingTo(d, city, round.key)).list.length,
    joined: mine ? { answer: mine.answer, pref: mine.pref } : null,
    woman: !womenOnlyBlock(me),
    needsPhoto: !me.photoId && !isDemoSeed(me.avatarSeed),
    table: seat && !seat.cancelledAt ? await show(d, seat, myId, me.interests ?? [], round.key, phase === "revealed", city) : null,
    called: Boolean(seat?.cancelledAt),
    last: await lastWeek(d, city, round.key, myId),
  });
}

type Db = Awaited<ReturnType<typeof getDb>>;

async function show(d: Db, t: Pick<Table, "memberIds" | "womenOnly" | "venue"> & { planId?: ObjectId }, myId: string, mine: string[], key: string, open: boolean, city: string) {
  const others = t.memberIds.filter((x) => x !== myId);
  const [users, says] = await Promise.all([
    d.collection("users").find({ _id: { $in: others.map((x) => new ObjectId(x)) } }).toArray(),
    signups(d).find({ _id: { $in: others.map((x) => `${key}:${x}`) } }).toArray(),
  ]);
  return {
    seats: t.memberIds.length,
    womenOnly: t.womenOnly,
    clues: users.map((u) => clueFor({ interests: (u.interests as string[]) ?? [], newHere: isNewcomer(u as { cityTenure?: unknown; createdAt?: Date }), area: u.neighborhood as string }, mine, label, city)),
    // sorted by the words, so the order gives nobody away
    answers: says.map((s) => s.answer).sort(),
    ...(open
      ? {
          people: users.map((u) => ({ id: String(u._id), name: first(u.name), photo: photoOf(u) })),
          venue: t.venue ? { name: t.venue.name, area: t.venue.area } : null,
          planId: t.planId ? String(t.planId) : null,
        }
      : {}),
  };
}

/** For a few days after, who wrote what. */
async function lastWeek(d: Db, city: string, key: string, myId: string) {
  const prev = new Date(Date.parse(key) - 7 * 864e5).toISOString().slice(0, 10);
  if (Date.now() > Date.parse(prev) + 5 * 864e5) return null;
  const t = await tables(d).findOne({ round: prev, city, memberIds: myId, revealedAt: { $exists: true } });
  if (!t) return null;
  const says = await signups(d).find({ _id: { $in: t.memberIds.filter((x) => x !== myId).map((x) => `${prev}:${x}`) } }).toArray();
  const users = await d.collection("users").find({ _id: { $in: says.map((s) => new ObjectId(s.userId)) } }).toArray();
  const by = new Map(users.map((u) => [String(u._id), u]));
  return { planId: String(t.planId), question: questionFor(prev), said: says.filter((s) => by.has(s.userId)).map((s) => ({ name: first(by.get(s.userId)!.name), photo: photoOf(by.get(s.userId)), answer: s.answer })) };
}

/** Say yes (or change your answer) while sign-ups are open: { answer, pref? }. */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!TABLE_CITIES.includes(me.city ?? "")) return NextResponse.json({ error: "The Saturday Table isn't in your city yet" }, { status: 400 });
  const now = new Date();
  const round = roundAt(now);
  if (phaseAt(round, now) !== "open") return NextResponse.json({ error: "This week's draw has happened. The next one opens Saturday evening" }, { status: 409 });
  if (!me.photoId && !isDemoSeed(me.avatarSeed)) return NextResponse.json({ error: "Add your photo first, so your table can find you" }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  const { answer, problem } = cleanAnswer(b.answer);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  // only women choose (not someone who switched to it this month); the safer option is the default
  const pref = !womenOnlyBlock(me) ? (isPref(b.pref) ? b.pref : "company") : "any";
  const d = await getDb();
  const userId = String(me._id);
  const clash = await findClash(d, userId, round.startsAt, TABLE_MINS);
  if (clash) return NextResponse.json({ error: `You're already going to ${clashLabel(clash)}. Leave that first` }, { status: 409 });
  await signups(d).updateOne({ _id: `${round.key}:${userId}` }, { $set: { round: round.key, city: me.city!, userId, answer, pref }, $setOnInsert: { createdAt: now } }, { upsert: true });
  return NextResponse.json({ ok: true });
}

/** Can't make it. Up to the reveal; after that it's a normal plan, and you leave it there. */
export async function DELETE() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const now = new Date();
  const round = roundAt(now);
  if (phaseAt(round, now) === "revealed") return NextResponse.json({ error: "Open the plan to leave it" }, { status: 409 });
  const d = await getDb();
  const userId = String(me._id);
  await signups(d).deleteOne({ _id: `${round.key}:${userId}` });
  await tables(d).updateOne({ round: round.key, memberIds: userId }, { $pull: { memberIds: userId } });
  return NextResponse.json({ ok: true });
}
