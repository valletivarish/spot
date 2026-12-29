import type { Db } from "mongodb";
import { ObjectId } from "mongodb";
import { distanceKm, type LatLng } from "./geo";

/** Reminders go out this long before a plan starts. */
export const REMIND_BEFORE_MS = 2 * 3600 * 1000;
/** You can say "I'm here" from 30 minutes before the start until the plan ends. */
export const CHECKIN_EARLY_MS = 30 * 60 * 1000;
/** Close enough to the venue to count as there (GPS in a city is often off by a few hundred metres). */
export const CHECKIN_RADIUS_KM = 0.6;

export type CheckinWindow = "early" | "open" | "over";

export function checkinWindow(start: Date, durationMins: number, now = Date.now()): CheckinWindow {
  if (now < start.getTime() - CHECKIN_EARLY_MS) return "early";
  if (now > start.getTime() + durationMins * 60 * 1000) return "over";
  return "open";
}

/**
 * Whether a check-in counts. With your location we compare it to the venue; without it
 * (GPS off or denied) you can still check in, but it's marked as not confirmed.
 */
export function checkinVerdict(venue: LatLng | null, you: LatLng | null): { ok: boolean; confirmed: boolean; km: number | null } {
  const km = distanceKm(venue, you);
  if (km == null) return { ok: true, confirmed: false, km: null };
  return { ok: km <= CHECKIN_RADIUS_KM, confirmed: km <= CHECKIN_RADIUS_KM, km };
}

const timeLabel = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/**
 * There is no job runner, so reminders are written when you next open the app: every plan you're
 * in that starts within two hours gets one Inbox row, once (the unique key stops repeats).
 */
export async function sendDueReminders(d: Db, userId: string, now = Date.now()): Promise<number> {
  const soon = await d
    .collection("activities")
    .find(
      { startAt: { $gt: new Date(now), $lte: new Date(now + REMIND_BEFORE_MS) }, status: { $ne: "cancelled" }, rsvps: { $elemMatch: { userId, status: "in" } } },
      { projection: { title: 1, startAt: 1, venueName: 1 } },
    )
    .toArray();
  let sent = 0;
  for (const a of soon) {
    const start = new Date(a.startAt as string | Date);
    const where = a.venueName ? ` at ${a.venueName}` : "";
    const r = await d.collection("notifications").updateOne(
      { userId: new ObjectId(userId), kind: "reminder", planId: String(a._id) },
      {
        $setOnInsert: {
          text: `${a.title} starts at ${timeLabel(start)}${where}. Tap "I'm here" when you arrive.`,
          href: `/meet/plans/${a._id}`,
          read: false,
          createdAt: new Date(now),
        },
      },
      { upsert: true },
    ).catch((e) => {
      // the other request made this reminder a moment ago (unique index): nothing to do
      if ((e as { code?: number }).code === 11000) return null;
      throw e;
    });
    if (r?.upsertedCount) sent++;
  }
  return sent;
}
