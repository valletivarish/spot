"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Loader2, Minus, Plus, Venus } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { useApp } from "@/components/app/AppContext";
import { DEFAULT_CATEGORIES, DEFAULT_SKILL_LEVELS } from "@/lib/config";
import { AppHeader } from "@/components/app/AppHeader";
import { Button } from "@/components/ui/Button";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { cn } from "@/lib/utils";
import type { ActivityDTO } from "@/lib/dto";

const inputCls = "w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold text-ink outline-none focus:border-coral";
const labelCls = "text-sm font-bold text-ink";

function nextDays(n: number) {
  const out: { iso: string; dow: string; day: string }[] = [];
  const base = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    out.push({
      iso: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
      dow: i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" }),
      day: String(d.getDate()),
    });
  }
  return out;
}

export default function CreateSpot() {
  const router = useRouter();
  const { user } = useApp();
  const { data: venueData } = useSWR<{ venues: { id: string; name: string; neighborhood: string }[] }>("/api/venues", fetcher);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [skill, setSkill] = useState<string | null>(null);
  const [date, setDate] = useState(nextDays(1)[0].iso);
  const [time, setTime] = useState("19:00");
  const [duration, setDuration] = useState(60);
  const [capacity, setCapacity] = useState(8);
  const [venueId, setVenueId] = useState<string | null>(null);
  const [venueName, setVenueName] = useState("");
  const [women, setWomen] = useState(false);
  const [recurrence, setRecurrence] = useState<"none" | "weekly" | "biweekly">("none");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const cat = useMemo(() => DEFAULT_CATEGORIES.find((c) => c.id === category), [category]);
  const skills = cat ? DEFAULT_SKILL_LEVELS[cat.skillSet] ?? [] : [];
  const days = useMemo(() => nextDays(14), []);

  function chooseCategory(id: string) {
    setCategory(id);
    const c = DEFAULT_CATEGORIES.find((x) => x.id === id);
    if (c) { setCapacity(c.defaultCapacity); setDuration(c.defaultDurationMins); setSkill(null); }
  }

  async function submit() {
    if (!title || !category) { setErr("Add a title and pick a category"); return; }
    setBusy(true); setErr(null);
    try {
      const startAt = new Date(`${date}T${time}:00`).toISOString();
      const r = await apiPost<{ activity: ActivityDTO }>("/api/activities", {
        title, category, skillLevel: skill ?? undefined, startAt, durationMins: duration, capacity,
        venueId, venueName: venueName || venueData?.venues.find((v) => v.id === venueId)?.name,
        neighborhood: user?.neighborhood, womenOnly: women, recurrence, description: desc,
        recurringDays: recurrence !== "none" ? [new Date(`${date}T${time}`).toLocaleDateString("en-US", { weekday: "short" }).toLowerCase()] : [],
        recurringTime: time,
      });
      router.push(`/spots/${r.activity.id}`);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <div className="pb-28">
      <AppHeader title="Create a Spot" subtitle="Plan a real-world activity" />
      <div className="space-y-5 px-4 pt-4">
        <div>
          <label className={labelCls}>What&apos;s the plan?</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sunday Box Cricket" className={cn(inputCls, "mt-1.5")} />
        </div>

        <div>
          <label className={labelCls}>Category</label>
          <div className="no-scrollbar mt-1.5 flex flex-wrap gap-2">
            {DEFAULT_CATEGORIES.map((c) => (
              <button key={c.id} onClick={() => chooseCategory(c.id)}
                className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold", category === c.id ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
                <CategoryIcon id={c.id} size={14} />{c.label}
              </button>
            ))}
          </div>
        </div>

        {skills.length > 1 && (
          <div>
            <label className={labelCls}>Skill level</label>
            <div className="mt-1.5 flex gap-2">
              {skills.map((s) => (
                <button key={s.id} onClick={() => setSkill(s.id)}
                  className={cn("flex-1 rounded-xl border py-2 text-sm font-semibold", skill === s.id ? "border-green bg-green-soft text-green-ink" : "border-line-strong text-ink-soft")}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className={labelCls}>When</label>
          <div className="no-scrollbar mt-1.5 flex gap-2 overflow-x-auto pb-1">
            {days.map((d) => (
              <button key={d.iso} onClick={() => setDate(d.iso)}
                className={cn("flex shrink-0 flex-col items-center rounded-2xl border px-3 py-2", date === d.iso ? "border-coral bg-coral text-white" : "border-line-strong text-ink-soft")}>
                <span className="text-[11px] font-bold uppercase">{d.dow}</span>
                <span className="font-display text-lg font-extrabold leading-none">{d.day}</span>
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-3">
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={cn(inputCls, "flex-1")} />
            <div className="flex items-center gap-2 rounded-2xl border border-line-strong px-3 py-2.5">
              <span className="text-sm font-semibold text-ink-soft">{duration}m</span>
              <button onClick={() => setDuration((d) => Math.max(15, d - 15))} className="text-ink-faint"><Minus size={16} /></button>
              <button onClick={() => setDuration((d) => d + 15)} className="text-coral"><Plus size={16} /></button>
            </div>
          </div>
        </div>

        <div>
          <label className={labelCls}>Where</label>
          <select value={venueId ?? ""} onChange={(e) => setVenueId(e.target.value || null)} className={cn(inputCls, "mt-1.5")}>
            <option value="">Pick a venue (or type below)</option>
            {venueData?.venues.map((v) => <option key={v.id} value={v.id}>{v.name} · {v.neighborhood}</option>)}
          </select>
          {!venueId && <input value={venueName} onChange={(e) => setVenueName(e.target.value)} placeholder="Or enter a place" className={cn(inputCls, "mt-2")} />}
        </div>

        <div>
          <label className={labelCls}>How many spots?</label>
          <div className="mt-1.5 flex items-center gap-4">
            <button onClick={() => setCapacity((c) => Math.max(2, c - 1))} className="grid size-11 place-items-center rounded-full border border-line-strong text-ink"><Minus size={18} /></button>
            <span className="font-display text-3xl font-extrabold tabular-nums text-ink">{capacity}</span>
            <button onClick={() => setCapacity((c) => c + 1)} className="grid size-11 place-items-center rounded-full border border-line-strong text-coral"><Plus size={18} /></button>
            {cat && <span className="text-xs text-ink-faint">default for {cat.label}: {cat.defaultCapacity}</span>}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={() => setWomen((w) => !w)}
            className={cn("flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold", women ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
            <Venus size={15} /> Women only
          </button>
        </div>

        <div>
          <label className={labelCls}>Repeats?</label>
          <div className="mt-1.5 flex gap-2">
            {(["none", "weekly", "biweekly"] as const).map((r) => (
              <button key={r} onClick={() => setRecurrence(r)}
                className={cn("flex-1 rounded-xl border py-2 text-sm font-semibold capitalize", recurrence === r ? "border-dusk bg-dusk-soft text-dusk" : "border-line-strong text-ink-soft")}>
                {r === "none" ? "One-time" : r}
              </button>
            ))}
          </div>
          {recurrence !== "none" && <p className="mt-1.5 text-xs text-ink-faint">A recurring Spot creates a group so your crew comes back every week.</p>}
        </div>

        <div>
          <label className={labelCls}>Details (optional)</label>
          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} placeholder="Anything people should know…" className={cn(inputCls, "mt-1.5 resize-none")} />
        </div>

        {err && <p className="text-sm font-semibold text-coral-ink">{err}</p>}
        <Button block size="lg" disabled={busy || !title || !category} onClick={submit}>
          {busy ? <Loader2 className="animate-spin" size={20} /> : "Create Spot"}
        </Button>
      </div>
    </div>
  );
}
