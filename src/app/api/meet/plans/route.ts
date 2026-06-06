import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/config";

const CAT: Record<string, string> = Object.fromEntries(
  (DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label])
);
const pretty = (id: string) => CAT[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

function whenLabel(d: Date) {
  const day = new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }).format(d);
  const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(d);
  return `${day}, ${time}`;
}

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const now = Date.now();
  const acts = await d.collection("activities").find({}).toArray();

  const plans = acts
    .map((a) => ({ a, start: new Date(a.startAt as string | Date) }))
    .filter((x) => x.start.getTime() >= now - 2 * 3600 * 1000)
    .sort((x, y) => x.start.getTime() - y.start.getTime())
    .slice(0, 20)
    .map(({ a, start }) => {
      const going = ((a.rsvps as { status: string }[]) ?? []).filter((r) => r.status === "in").length;
      const capacity = (a.capacity as number) ?? 0;
      return {
        id: String(a._id),
        title: a.title as string,
        category: pretty(a.category as string),
        neighborhood: (a.neighborhood as string) ?? "Nearby",
        venue: (a.venueName as string) ?? "",
        when: whenLabel(start),
        going,
        capacity,
        spotsLeft: Math.max(0, capacity - going),
        womenOnly: Boolean(a.womenOnly),
        recurring: a.recurrence && a.recurrence !== "once",
      };
    });

  return NextResponse.json({ plans });
}
