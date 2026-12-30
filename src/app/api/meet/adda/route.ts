import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { addaFor, castVote, roomsFor, todayFor } from "@/lib/addaVotes";
import { activeNow } from "@/app/api/meet/vibes/faces";
import { cleanFilms, isCinema } from "@/lib/films";
import { getDb } from "@/lib/db";
import { allow, tooMany } from "@/lib/rateLimit";
import { getCurrentUser } from "@/lib/session";

/** Today's question. `?rooms=1` adds the two talk rooms of your city. */
export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const adda = await addaFor(d, me);
  if (new URL(req.url).searchParams.get("rooms") !== "1") return NextResponse.json(adda);
  const rooms = await roomsFor(d, me.city ?? "");
  const now = await activeNow(rooms.map((r) => r.id));
  return NextResponse.json({ ...adda, rooms: rooms.map((r) => ({ ...r, live: now.get(r.id) ?? 0 })) });
}

/** { q, option } answers today's question. */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = (await req.json().catch(() => null)) ?? {};
  const q = todayFor(me);
  if (b.q !== q.id) return NextResponse.json({ error: "There's a new question now. Have a look." }, { status: 409 });
  if (!Number.isInteger(b.option) || b.option < 0 || b.option >= q.options.length) return NextResponse.json({ error: "Pick one of the answers" }, { status: 400 });
  const d = await getDb();
  if (!(await allow(d, `adda:${me._id}`, 30, 3600))) return tooMany();
  await castVote(d, me, b.option);
  return NextResponse.json(await addaFor(d, me));
}

/** { cinema?, films? } whose films you grew up with, and the ones you'd watch again. */
export async function PATCH(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = (await req.json().catch(() => null)) ?? {};
  const set: Record<string, unknown> = {};
  if (isCinema(b.cinema)) set.cinema = b.cinema;
  if (Array.isArray(b.films)) set.films = cleanFilms(b.films);
  if (!Object.keys(set).length) return NextResponse.json({ error: "Nothing to save" }, { status: 400 });
  const d = await getDb();
  if (!(await allow(d, `films:${me._id}`, 200, 3600))) return tooMany("That's a lot of changes. Try again in an hour.");
  await d.collection("users").updateOne({ _id: new ObjectId(String(me._id)) }, { $set: set });
  return NextResponse.json({ ok: true });
}
