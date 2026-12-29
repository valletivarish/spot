import { NextResponse } from "next/server";
import type { Db } from "mongodb";

type Hit = { _id: string; n: number; expireAt: Date };

/**
 * Counts one use of `key` and says if it's still within `max` per `windowSec`. Kept in Mongo so every
 * server instance shares the count; expired rows are removed by the TTL index in db.ts.
 */
// ponytail: fixed windows, so up to 2x max can pass across a boundary; use a sliding window if that matters
export async function allow(d: Db, key: string, max: number, windowSec: number, now = Date.now()): Promise<boolean> {
  const slot = Math.floor(now / 1000 / windowSec);
  const bump = () => d.collection<Hit>("rateLimits").findOneAndUpdate({ _id: `${key}:${slot}` }, { $inc: { n: 1 }, $setOnInsert: { expireAt: new Date((slot + 1) * windowSec * 1000) } }, { upsert: true, returnDocument: "after" });
  const row = await bump().catch((e) => (e?.code === 11000 ? bump() : Promise.reject(e))); // two first hits at once
  return (row?.n ?? 1) <= max;
}

export const tooMany = (error = "You're going a bit fast. Try again in a moment.") => NextResponse.json({ error }, { status: 429 });
