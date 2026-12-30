"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CalendarHeart, MapPin, Search, Check, Send, Share2, CalendarPlus, Clock } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { areaFor } from "@/lib/dating";
import { useDialog } from "./useDialog";

export type DatePlace = { name: string; area: string; businessId?: string; photo?: string };
export type DateInfo = { place: DatePlace; at: string; status: "pending" | "accepted" | "declined" | "replaced" };
type Venue = DatePlace & { businessId: string; kind: string; photo: string };

const TIMES: [number, number][] = [[8, 30], [11, 0], [13, 0], [16, 30], [18, 30], [20, 0]];
const fmtTime = (h: number, m: number) => new Date(2000, 0, 1, h, m).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
export const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function days() {
  const out: { key: string; label: string; date: Date }[] = [];
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const d = new Date(base.getTime() + i * 86_400_000);
    const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" });
    out.push({ key: d.toDateString(), label, date: d });
  }
  return out;
}

/** Bottom sheet: pick a Spot venue (or search any place), a day and a time, send the invite. */
export function DatePlanner({ convoId, name, initial, initialAt, onClose, onSent }: {
  convoId: string;
  name: string;
  initial?: DatePlace;
  /** a time already in mind, such as the evening you both said yes to */
  initialAt?: string;
  onClose: () => void;
  onSent: (msg: { id: string; fromId: string; text: string; createdAt: string; date: DateInfo }) => void;
}) {
  const [venues, setVenues] = useState<Venue[] | null>(null);
  const [place, setPlace] = useState<DatePlace | null>(initial ?? null);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<DatePlace[]>([]);
  const dayList = useMemo(() => days(), []);
  const [now] = useState(() => Date.now());
  const [day, setDay] = useState<string | null>(initialAt ? new Date(initialAt).toDateString() : null);
  const [time, setTime] = useState<[number, number] | null>(initialAt ? [new Date(initialAt).getHours(), new Date(initialAt).getMinutes()] : null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const box = useDialog(onClose);

  useEffect(() => {
    fetch(`/api/chat/${convoId}/date`).then((r) => r.json()).then((d) => setVenues(d.venues ?? [])).catch(() => setVenues([]));
  }, [convoId]);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(() => {
      fetch(`/api/places?q=${encodeURIComponent(q.trim())}`)
        .then((r) => r.json())
        .then((d) => setFound((d.places ?? []).map((p: { name: string; address: string }) => ({ name: p.name, area: p.address }))))
        .catch(() => setFound([]));
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const at = useMemo(() => {
    const d = dayList.find((x) => x.key === day);
    if (!d || !time) return null;
    const t = new Date(d.date);
    t.setHours(time[0], time[1], 0, 0);
    return t;
  }, [day, time, dayList]);

  async function send() {
    if (!place || !at || busy) return;
    setBusy(true);
    setErr("");
    const body = { place: place.businessId ? { businessId: place.businessId } : { name: place.name, area: place.area }, at: at.toISOString() };
    const r = await fetch(`/api/chat/${convoId}/date`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok || !d?.id) {
      haptic("warning");
      setErr(d?.error ?? "Could not send the invite. Try again.");
      return;
    }
    haptic("tap", "send");
    onSent(d);
  }

  const pick = (p: DatePlace) => {
    haptic("tick");
    setPlace(p);
  };

  return (
    <>
      <motion.div className="fixed inset-0 z-50 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={`Plan a date with ${name}`}
        className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] max-w-[440px] overflow-y-auto rounded-t-[30px] border-t border-line bg-bg-2 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%", transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } }}
        transition={{ type: "spring", stiffness: 380, damping: 36 }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />
        <h2 className="font-display text-[24px] leading-tight text-ink">Plan a date with {name}</h2>
        <p className="mt-1 text-[13.5px] text-ink-soft">Pick a place and a time. {name} can say yes or suggest another.</p>

        <p className="mb-2 mt-5 text-[13px] font-semibold text-ink-soft">Where</p>
        {venues === null ? (
          <div className="flex gap-2.5">
            {[0, 1, 2].map((i) => <div key={i} className="h-[136px] w-36 shrink-0 animate-pulse rounded-2xl bg-white/5" />)}
          </div>
        ) : venues.length > 0 ? (
          <div className="-mx-5 flex snap-x gap-2.5 overflow-x-auto px-5 pb-1">
            {venues.map((v) => {
              const on = place?.businessId === v.businessId;
              return (
                <button
                  key={v.businessId}
                  onClick={() => pick(v)}
                  aria-pressed={on}
                  className={`press relative w-36 shrink-0 snap-start overflow-hidden rounded-2xl border text-left transition-colors ${on ? "border-rose" : "border-line"}`}
                >
                  <img src={v.photo} alt="" className="h-20 w-full object-cover" />
                  {on && <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-rose text-white"><Check size={14} strokeWidth={3} /></span>}
                  <span className="block px-2.5 py-2">
                    <span className="block truncate text-[13.5px] font-semibold text-ink">{v.name}</span>
                    <span className="block truncate text-[12px] text-ink-faint">{v.area}</span>
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        <label className="mt-3 flex h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4">
          <Search size={16} className="shrink-0 text-ink-faint" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              if (e.target.value.trim().length < 2) setFound([]);
            }}
            aria-label="Search any place"
            placeholder="Search any place"
            className="min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-faint"
          />
        </label>
        {found.length > 0 && (
          <ul className="mt-1.5 overflow-hidden rounded-2xl border border-line bg-surface">
            {found.slice(0, 5).map((p, i) => (
              <li key={i}>
                <button
                  onClick={() => {
                    pick(p);
                    setQ("");
                    setFound([]);
                  }}
                  className="press flex w-full items-center gap-3 px-4 py-2.5 text-left"
                >
                  <MapPin size={16} className="shrink-0 text-ink-faint" />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold text-ink">{p.name}</span>
                    <span className="block truncate text-[12px] text-ink-faint">{p.area}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {place && !place.businessId && (
          <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink">
            <MapPin size={14} className="text-rose" /> {place.name}
            {areaFor(place.name, place.area) && <span className="text-ink-faint">· {areaFor(place.name, place.area)}</span>}
          </p>
        )}

        <p className="mb-2 mt-6 text-[13px] font-semibold text-ink-soft">When</p>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          {dayList.map((d) => (
            <button
              key={d.key}
              onClick={() => {
                haptic("tick");
                setDay(d.key);
              }}
              aria-pressed={day === d.key}
              className={`press shrink-0 rounded-full px-4 py-2 text-[13.5px] font-semibold transition-colors ${day === d.key ? "bg-rose text-white" : "bg-white/[0.06] text-ink-soft"}`}
            >
              {d.label}
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {TIMES.map(([h, m]) => {
            const d = dayList.find((x) => x.key === day);
            const past = d ? new Date(d.date).setHours(h, m) < now : false;
            const on = time?.[0] === h && time?.[1] === m;
            return (
              <button
                key={`${h}:${m}`}
                disabled={past}
                onClick={() => {
                  haptic("tick");
                  setTime([h, m]);
                }}
                aria-pressed={on && !past}
                className={`press rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition-colors disabled:opacity-30 ${on && !past ? "border-rose bg-rose-soft text-rose" : "border-line text-ink-soft"}`}
              >
                {fmtTime(h, m)}
              </button>
            );
          })}
        </div>

        {place && at && (
          <p className="mt-5 text-[13.5px] text-ink-soft">
            {place.name}, <span className="font-semibold text-ink">{fmtWhen(at.toISOString())}</span>
          </p>
        )}
        {err && <p className="mt-2 text-[13px] text-rose">{err}</p>}
        <button
          onClick={send}
          disabled={!place || !at || busy || +at < now}
          className="press mt-3 flex h-13 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff6a8b] to-rose-deep py-3.5 text-[15px] font-semibold text-white transition-opacity disabled:opacity-40"
          style={{ boxShadow: "var(--shadow-rose)" }}
        >
          <Send size={17} /> {busy ? "Sending" : "Send invite"}
        </button>
      </motion.div>
    </>
  );
}

const shareText = (name: string, d: DateInfo) =>
  `Heads up: I'm meeting ${name} from Spot at ${d.place.name}${areaFor(d.place.name, d.place.area) ? `, ${areaFor(d.place.name, d.place.area)}` : ""} on ${fmtWhen(d.at)}. I'll text you after.`;

function calendarLink(name: string, d: DateInfo) {
  const s = new Date(d.at);
  const e = new Date(+s + 2 * 3_600_000);
  const z = (x: Date) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const p = new URLSearchParams({ action: "TEMPLATE", text: `Date with ${name}`, dates: `${z(s)}/${z(e)}`, location: [d.place.name, areaFor(d.place.name, d.place.area)].filter(Boolean).join(", ") });
  return `https://calendar.google.com/calendar/render?${p}`;
}

/** The invite as it sits in the thread. The invitee answers; once accepted, both can share it or add it to a calendar. */
export function DateCard({ date, mine, name, onAnswer, onSuggest }: {
  date: DateInfo;
  mine: boolean;
  name: string;
  onAnswer: (action: "accept" | "decline") => void;
  onSuggest: () => void;
}) {
  const { place, status } = date;
  const [now] = useState(() => Date.now());
  const past = +new Date(date.at) < now;
  const dim = status === "declined" || status === "replaced";
  const eyebrow =
    status === "accepted" ? (past ? "You went on a date" : "It's a date") : status === "declined" ? "Not this time" : status === "replaced" ? "Plans changed" : mine ? "You asked" : `${name} asked you out`;

  return (
    <div className={`w-[82%] overflow-hidden rounded-3xl border bg-surface ${status === "accepted" ? "border-rose/50" : "border-line"} ${dim ? "opacity-55" : ""}`}
      style={status === "accepted" ? { boxShadow: "var(--shadow-rose)" } : undefined}>
      {place.photo ? (
        <img src={place.photo} alt="" className="h-28 w-full object-cover" />
      ) : (
        <div className="grid h-16 place-items-center bg-rose-soft text-rose"><MapPin size={22} /></div>
      )}
      <div className="p-3.5">
        <p className={`flex items-center gap-1.5 text-[12px] font-semibold ${status === "accepted" ? "text-rose" : "text-ink-faint"}`}>
          {status === "accepted" ? <Check size={13} strokeWidth={3} /> : <CalendarHeart size={13} />} {eyebrow}
        </p>
        <p className={`mt-1 font-display text-[19px] leading-tight text-ink ${dim ? "line-through decoration-1" : ""}`}>{place.name}</p>
        {areaFor(place.name, place.area) && <p className="text-[12.5px] text-ink-faint">{areaFor(place.name, place.area)}</p>}
        <p className="mt-2 flex items-center gap-1.5 text-[13.5px] font-semibold text-ink"><Clock size={14} className="text-ink-faint" /> {fmtWhen(date.at)}</p>

        {status === "pending" && !mine && !past && (
          <div className="mt-3 grid gap-2">
            <button onClick={() => onAnswer("accept")} className="press h-11 rounded-full bg-rose text-[14.5px] font-semibold text-white">I&apos;m in</button>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={onSuggest} className="press h-10 rounded-full border border-line-strong text-[13px] font-semibold text-ink">Another time</button>
              <button onClick={() => onAnswer("decline")} className="press h-10 rounded-full border border-line text-[13px] font-semibold text-ink-soft">Can&apos;t make it</button>
            </div>
          </div>
        )}
        {status === "pending" && mine && <p className="mt-2.5 text-[12.5px] text-ink-faint">Waiting for {name} to answer</p>}
        {status === "pending" && past && !mine && <p className="mt-2.5 text-[12.5px] text-ink-faint">This time has passed</p>}
        {status === "accepted" && !past && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(shareText(name, date))}`} target="_blank" rel="noreferrer"
              onClick={() => haptic("tap")}
              className="press flex h-10 items-center justify-center gap-1.5 rounded-full border border-line-strong text-[13px] font-semibold text-ink">
              <Share2 size={14} /> Tell a friend
            </a>
            <a href={calendarLink(name, date)} target="_blank" rel="noreferrer"
              className="press flex h-10 items-center justify-center gap-1.5 rounded-full border border-line-strong text-[13px] font-semibold text-ink">
              <CalendarPlus size={14} /> Calendar
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
