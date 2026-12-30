import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { closesAt, slotsAfter } from "@/lib/again";
import { hiddenFor } from "@/lib/dating";
import { againVotes, endOf, lastEvening, settleTable } from "@/lib/tableAgain";
import { womenOnlyBlock } from "@/lib/womenOnly";

const strings = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter((y): y is string => typeof y === "string"))] : []);

/** Who I'd see again and when I could, privately: { tableId, picks, times, company? }. An empty list is a fine answer. Can be changed until it's settled. */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = (await req.json().catch(() => null)) ?? {};
  const d = await getDb();
  const now = new Date();
  const id = String(me._id);
  const last = await lastEvening(d, id, now);
  if (!last || last.t._id !== b.tableId) return NextResponse.json({ error: "That table is closed" }, { status: 404 });
  const close = closesAt(endOf(last.t));
  if (last.t.againAt || now >= close) return NextResponse.json({ error: "Picks for this table have closed" }, { status: 409 });
  const hidden = await hiddenFor(d, me);
  const picks = strings(b.picks).filter((x) => x !== id && last.ids.includes(x) && !hidden.has(x));
  const slots = new Set(slotsAfter(close).map((s) => s.toISOString()));
  const times = picks.length ? strings(b.times).filter((x) => slots.has(x)) : [];
  // women come only if another woman does, unless they say otherwise
  const company = !womenOnlyBlock(me) && b.company !== false;
  await againVotes(d).updateOne({ _id: `${last.t._id}:${id}` }, { $set: { tableId: last.t._id, userId: id, picks, times, company, at: now } }, { upsert: true });
  await settleTable(d, last.t, last.ids, now);
  return NextResponse.json({ ok: true });
}
