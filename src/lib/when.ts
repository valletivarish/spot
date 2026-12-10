// Time-awareness for plans, groups and rooms: Spot always says what is live,
// what is about to start, and what is later. Pure functions; `now` is injectable for tests.

export type WhenTone = "live" | "soon" | "today" | "later" | "past";

const HOUR = 36e5;

function clock(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const hh = h % 12 || 12;
  return m === 0 ? `${hh} ${h < 12 ? "am" : "pm"}` : `${hh}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** "Live now", "Starts in 40 min", "Tonight 8 pm", "Tomorrow 7 am", "Sat 6 am", "Ended". */
export function whenLabel(start: string | Date, durationMins = 90, now: Date = new Date()): { label: string; tone: WhenTone } {
  const s = new Date(start);
  const end = new Date(+s + durationMins * 6e4);
  const diff = +s - +now;
  if (+now >= +s && +now < +end) return { label: "Live now", tone: "live" };
  if (+now >= +end) return { label: "Ended", tone: "past" };
  if (diff < HOUR) return { label: `Starts in ${Math.max(1, Math.ceil(diff / 6e4))} min`, tone: "soon" };
  if (diff < 3 * HOUR) {
    const mins = Math.ceil(diff / 6e4);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return { label: m ? `Starts in ${h}h ${m}m` : `Starts in ${h}h`, tone: "soon" };
  }
  if (sameDay(s, now)) return { label: `${s.getHours() >= 17 ? "Tonight" : "Today"} ${clock(s)}`, tone: "today" };
  if (sameDay(s, addDays(now, 1))) return { label: `Tomorrow ${clock(s)}`, tone: "later" };
  return { label: `${s.toLocaleDateString("en-IN", { weekday: "short" })} ${clock(s)}`, tone: "later" };
}

/** Group heading for a list of dated items: "Today", "Tomorrow", "Saturday 13 Dec". */
export function dayBucket(start: string | Date, now: Date = new Date()): string {
  const s = new Date(start);
  if (sameDay(s, now)) return "Today";
  if (sameDay(s, addDays(now, 1))) return "Tomorrow";
  return s.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
}

/** Groups already-sorted items by dayBucket, keeping order. */
export function groupByDay<T>(items: T[], getStart: (t: T) => string | Date, now: Date = new Date()): { day: string; items: T[] }[] {
  const out: { day: string; items: T[] }[] = [];
  for (const it of items) {
    const day = dayBucket(getStart(it), now);
    const last = out[out.length - 1];
    if (last && last.day === day) last.items.push(it);
    else out.push({ day, items: [it] });
  }
  return out;
}
