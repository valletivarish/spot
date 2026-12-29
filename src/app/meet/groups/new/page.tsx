"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Users } from "lucide-react";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { coverFor } from "@/lib/covers";
import { haptic } from "@/lib/haptics";
import { ContextAd } from "@/components/ContextAd";
import { GROUP_ABOUT_MAX, GROUP_NAME, WEEKDAYS, parseGroup } from "@/lib/groupDraft";
import { cadenceLabel } from "../rhythm";

const CATS = DEFAULT_CATEGORIES as { id: string; label: string }[];
const DAY: Record<string, string> = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" };
const TIMES = ["06:00", "07:00", "09:00", "17:00", "18:30", "20:00"];
const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
};

type Me = { city: string; neighborhood?: string; areas: string[]; interestIds: string[]; gender?: string };

export default function NewGroupPage() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [area, setArea] = useState("");
  const [about, setAbout] = useState("");
  const [days, setDays] = useState<string[]>([]);
  const [time, setTime] = useState("");
  const [womenOnly, setWomenOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/meet/me")
      .then((r) => r.json())
      .then((d) => {
        setMe(d);
        setArea((a) => a || d.neighborhood || "");
      })
      .catch(() => {});
  }, []);

  // your interests first, so the usual pick is one tap away
  const cats = me ? [...CATS].sort((a, b) => Number(me.interestIds.includes(b.id)) - Number(me.interestIds.includes(a.id))) : CATS;
  const body = { name, category, neighborhood: area, description: about, recurringDays: days, recurringTime: time, womenOnly };
  const { problem } = parseGroup(body, CATS.map((c) => c.id), me?.areas ?? [], me?.gender);

  async function create() {
    if (problem || busy) return setErr(problem ?? "");
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/meet/groups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (d.id) return router.push(`/meet/groups/${d.id}`); // same name already exists here: go there
        return setErr(d.error ?? "Couldn't create the group. Try again");
      }
      haptic("success");
      router.replace(`/meet/groups/${d.id}`);
    } finally {
      setBusy(false);
    }
  }

  const chip = (on: boolean) => `press rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${on ? "border-mint bg-mint text-white" : "border-line-strong bg-surface text-ink-soft"}`;
  const label = "mb-2 mt-6 block px-1 text-[13px] font-semibold text-ink-faint";

  return (
    <div className="px-4 pb-8 pt-3">
      <button onClick={() => router.back()} aria-label="Back" className="press mb-3 grid size-10 place-items-center rounded-full bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-card)" }}>
        <ArrowLeft size={18} />
      </button>
      <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight text-ink">Start a group</h1>
      <p className="mt-2 text-[14.5px] text-ink-soft">A regular thing with the same faces: a Sunday run, a weekly game night. You&apos;ll be its admin.</p>

      {category && (
        // eslint-disable-next-line @next/next/no-img-element
        <img loading="lazy" decoding="async" src={coverFor(category, name || category)} alt="" className="rise mt-5 h-32 w-full rounded-[24px] object-cover" />
      )}

      <label className={label} htmlFor="gname">Name</label>
      <input id="gname" value={name} maxLength={GROUP_NAME.max} onChange={(e) => setName(e.target.value)} placeholder="Kondapur Sunday Box Cricket"
        className="h-12 w-full rounded-2xl border border-line-strong bg-surface px-4 text-[16px] text-ink outline-none focus:border-mint" />

      <p className={label}>What you&apos;ll do</p>
      <div className="flex flex-wrap gap-2">
        {cats.map((c) => (
          <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={chip(category === c.id)}>{c.label}</button>
        ))}
      </div>

      <p className={label}>Where it meets{me?.city ? ` in ${me.city}` : ""}</p>
      {me && me.areas.length > 0 ? (
        <div className="no-bar -mx-4 flex gap-2 overflow-x-auto px-4">
          {me.areas.map((a) => (
            <button key={a} type="button" aria-pressed={area === a} onClick={() => setArea(a)} className={`${chip(area === a)} shrink-0`}>{a}</button>
          ))}
        </div>
      ) : (
        <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Your area" className="h-12 w-full rounded-2xl border border-line-strong bg-surface px-4 text-[16px] text-ink outline-none focus:border-mint" />
      )}

      <p className={label}>When it meets <span className="font-normal">(optional)</span></p>
      <div className="flex gap-1.5">
        {WEEKDAYS.map((d) => {
          const on = days.includes(d);
          return (
            <button key={d} type="button" aria-pressed={on} onClick={() => setDays((cur) => (on ? cur.filter((x) => x !== d) : [...cur, d]))}
              className={`press h-10 flex-1 rounded-full border text-[13px] font-semibold ${on ? "border-mint bg-mint text-white" : "border-line-strong bg-surface text-ink-soft"}`}>
              {DAY[d]}
            </button>
          );
        })}
      </div>
      {days.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {TIMES.map((t) => (
            <button key={t} type="button" aria-pressed={time === t} onClick={() => setTime(t)} className={chip(time === t)}>{clock(t)}</button>
          ))}
        </div>
      )}
      {days.length > 0 && time && <p className="mt-2 px-1 text-[13px] text-mint-deep">Meets {cadenceLabel(days, time)}</p>}

      <label className={label} htmlFor="gabout">About <span className="font-normal">(optional)</span></label>
      <textarea id="gabout" value={about} maxLength={GROUP_ABOUT_MAX} onChange={(e) => setAbout(e.target.value)} rows={3}
        placeholder="Who it's for, what to bring, how it usually goes"
        className="w-full resize-none rounded-2xl border border-line-strong bg-surface px-4 py-3 text-[16px] text-ink outline-none focus:border-mint" />

      {me?.gender === "female" && (
        <button type="button" onClick={() => setWomenOnly((v) => !v)} aria-pressed={womenOnly}
          className={`press mt-4 flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-[14px] font-semibold ${womenOnly ? "border-mint bg-mint-soft text-mint-deep" : "border-line-strong text-ink-soft"}`}>
          Women only
          <span className={`grid h-6 w-10 rounded-full p-0.5 ${womenOnly ? "bg-mint" : "bg-surface-2"}`}><span className={`size-5 rounded-full bg-white shadow-sm transition-transform ${womenOnly ? "translate-x-4" : ""}`} /></span>
        </button>
      )}

      {/* a turf for a box-cricket group, a cafe for a board-game night: one quiet, relevant ad */}
      {category && <ContextAd interest={category} className="mt-6" />}

      {err && <p role="alert" className="mt-4 px-1 text-[13.5px] font-semibold text-rose">{err}</p>}
      <div className="mt-6">
        <button onClick={create} disabled={busy} aria-disabled={!!problem}
          className={`press flex h-14 w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold ${problem ? "bg-surface-2 text-ink-faint" : "bg-ink text-bg"}`}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Users size={18} />} {problem && (name || category) ? problem : "Create group"}
        </button>
      </div>
    </div>
  );
}
