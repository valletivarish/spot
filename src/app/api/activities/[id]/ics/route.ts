import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";

const z = (dt: Date) => dt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => String(s).replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");

export async function GET(_req: Request, ctx: RouteContext<"/api/activities/[id]/ics">) {
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return new Response("Not found", { status: 404 });
  const cols = await db();
  const a = await cols.activities.findOne({ _id: new ObjectId(id) });
  if (!a) return new Response("Not found", { status: 404 });

  const start = new Date(a.startAt);
  const end = new Date(start.getTime() + a.durationMins * 60000);
  const body = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Spot//EN", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${id}@spot`,
    `DTSTAMP:${z(new Date())}`,
    `DTSTART:${z(start)}`,
    `DTEND:${z(end)}`,
    `SUMMARY:${esc(a.title)}`,
    `LOCATION:${esc(a.venueName || a.neighborhood)}`,
    `DESCRIPTION:${esc(a.description || "Your Spot activity")}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");

  return new Response(body, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="spot-${id}.ics"`,
    },
  });
}
