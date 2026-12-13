// A group's weekly rhythm: which weekdays it meets, and when the next session is.
// Shared by the Groups segment on /meet/plans and the group detail page.

const WEEK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const JS_DAY = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const FULL: Record<string, string> = { mon: "Mondays", tue: "Tuesdays", wed: "Wednesdays", thu: "Thursdays", fri: "Fridays", sat: "Saturdays", sun: "Sundays" };

/** "Wednesdays and Sundays at 6 am" */
export function cadenceLabel(days: string[], time: string): string {
  const d = WEEK.filter((k) => days.includes(k)).map((k) => FULL[k]);
  const when = d.length > 2 ? `${d.slice(0, -1).join(", ")} and ${d[d.length - 1]}` : d.join(" and ");
  const [h, m] = (time || "").split(":").map(Number);
  if (!Number.isFinite(h)) return when;
  const clock = `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
  return when ? `${when} at ${clock}` : clock;
}

/** Next start from a weekly rhythm (local time), or null when the group has no rhythm. */
export function nextFromRhythm(days: string[], time: string, now: Date = new Date()): Date | null {
  if (!days.length) return null;
  const [h, m] = (time || "00:00").split(":").map(Number);
  for (let i = 0; i < 8; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    d.setHours(h || 0, m || 0, 0, 0);
    if (days.includes(JS_DAY[d.getDay()]) && +d > +now) return d;
  }
  return null;
}

/** M T W T F S S with the meeting days filled mint. `onPhoto` for use on a dark scrim. */
export function WeekDots({ days, onPhoto = false, size = 22 }: { days: string[]; onPhoto?: boolean; size?: number }) {
  return (
    <span className="flex items-center gap-1" aria-label={`Meets ${cadenceLabel(days, "")}`}>
      {WEEK.map((k) => {
        const on = days.includes(k);
        return (
          <span
            key={k}
            aria-hidden
            className={`grid place-items-center rounded-full text-[10px] font-semibold ${
              on ? "bg-mint text-white" : onPhoto ? "bg-white/15 text-white/70" : "bg-surface-2 text-ink-faint"
            }`}
            style={{ width: size, height: size }}
          >
            {k[0].toUpperCase()}
          </span>
        );
      })}
    </span>
  );
}
