import { ObjectId, type Db } from "mongodb";

/** A plan you're already in that overlaps the time you're trying to book. */
export interface Clash {
  id: string;
  title: string;
  startAt: string;
  durationMins: number;
}

const MIN = 6e4;
// No plan runs longer than this, so we only look at plans that start within this window before.
const LONGEST_MINS = 12 * 60;

/** Two time ranges overlap when each one starts before the other ends. Touching ends is fine. */
export function overlaps(aStart: number, aMins: number, bStart: number, bMins: number): boolean {
  return aStart < bStart + bMins * MIN && bStart < aStart + aMins * MIN;
}

/**
 * The first plan `userId` is going to that overlaps [start, start + durationMins), skipping
 * `exceptId` (the plan being joined). Plans that have already ended don't count.
 */
export async function findClash(d: Db, userId: string, start: Date, durationMins: number, exceptId?: string): Promise<Clash | null> {
  const from = new Date(+start - LONGEST_MINS * MIN);
  const to = new Date(+start + durationMins * MIN);
  const mine = await d
    .collection("activities")
    .find(
      {
        startAt: { $gte: from, $lt: to },
        status: { $ne: "cancelled" },
        rsvps: { $elemMatch: { userId, status: "in" } },
        ...(exceptId && ObjectId.isValid(exceptId) ? { _id: { $ne: new ObjectId(exceptId) } } : {}),
      },
      { projection: { title: 1, startAt: 1, durationMins: 1 } },
    )
    .sort({ startAt: 1 })
    .toArray();
  const now = Date.now();
  for (const a of mine) {
    const s = +new Date(a.startAt as string | Date);
    const mins = Number(a.durationMins) || 60;
    if (s + mins * MIN <= now) continue;
    if (overlaps(+start, durationMins, s, mins)) {
      return { id: String(a._id), title: a.title as string, startAt: new Date(s).toISOString(), durationMins: mins };
    }
  }
  return null;
}

/** "Box Cricket, Sun 7:00 am" in IST, for error messages. */
export function clashLabel(c: Clash): string {
  const t = new Intl.DateTimeFormat("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date(c.startAt));
  return `${c.title} (${t})`;
}
