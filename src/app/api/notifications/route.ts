import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { formatDay, formatTimeRange } from "@/lib/utils";

// Derived notifications (no separate store needed for v1): upcoming RSVPs + host nudges.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const cols = await db();
  const uid = user._id!.toString();

  const upcoming = await cols.activities
    .find({ "rsvps.userId": user._id, status: "active", startAt: { $gte: new Date(), $lte: new Date(Date.now() + 5 * 86400e3) } })
    .sort({ startAt: 1 }).limit(10).toArray();

  const items = upcoming.map((a) => {
    const going = (a.rsvps ?? []).filter((r) => r.status === "in").length;
    const left = Math.max(0, a.capacity - going);
    const day = formatDay(a.startAt);
    const mine = a.organizerId.toString() === uid;
    return {
      id: a._id!.toString(),
      kind: mine ? "host" : "reminder",
      emoji: mine ? "🎟️" : "📍",
      title: mine ? `Your "${a.title}" is filling up` : `Coming up: ${a.title}`,
      text: `${day.dow} ${day.day} ${day.mon} · ${formatTimeRange(a.startAt, a.durationMins)} · ${left} spots left`,
      href: `/spots/${a._id!.toString()}`,
      createdAt: a.startAt.toISOString(),
    };
  });

  items.push({
    id: "welcome", kind: "system", emoji: "👋",
    title: "Welcome to Spot", text: "Find your people nearby. Show up. Be a regular.",
    href: "/spots", createdAt: user.createdAt?.toISOString?.() ?? new Date().toISOString(),
  });

  return json({ notifications: items });
}
