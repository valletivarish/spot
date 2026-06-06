"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { VenueInput } from "@/components/VenueInput";

const SKILLS = ["all-levels", "beginner", "intermediate", "advanced"];
const cats = (DEFAULT_CATEGORIES as { id: string; label: string }[]) ?? [];

export default function CreatePlan() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(cats[0]?.id ?? "cafe");
  const [startAt, setStartAt] = useState("");
  const [venueName, setVenue] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [capacity, setCapacity] = useState(8);
  const [skillLevel, setSkill] = useState("all-levels");
  const [womenOnly, setWomen] = useState(false);
  const [busy, setBusy] = useState(false);

  const valid = title.trim() && startAt;

  async function create() {
    if (!valid) return;
    setBusy(true);
    try {
      const r = await fetch("/api/meet/plans", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, category, startAt: new Date(startAt).toISOString(), venueName, capacity, skillLevel, womenOnly, lat: coords?.lat, lng: coords?.lng }),
      });
      const d = await r.json();
      if (d.id) router.push(`/meet/plans/${d.id}`);
    } finally {
      setBusy(false);
    }
  }

  const field = "w-full rounded-2xl border border-line-strong bg-bg-2 px-4 py-3 text-[15px] text-ink outline-none placeholder:text-ink-faint focus:border-mint";

  return (
    <div className="px-4 pt-3">
      <button onClick={() => router.back()} className="press mb-3 grid size-9 place-items-center rounded-full bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-card)" }}>
        <ArrowLeft size={18} />
      </button>
      <h1 className="font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink">Start a plan</h1>
      <p className="mt-1.5 text-sm text-ink-soft">Pick a time and place. People nearby can join.</p>

      <div className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-ink-faint">What is the plan</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sunday box cricket" className={field} maxLength={120} />
        </div>
        <div>
          <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-ink-faint">Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-ink-faint">When</label>
          <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} className={field} />
        </div>
        <div>
          <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-ink-faint">Where</label>
          <VenueInput
            value={venueName}
            onChange={(v) => {
              setVenue(v);
              setCoords(null);
            }}
            onPick={(p) => {
              setVenue(p.name);
              setCoords({ lat: p.lat, lng: p.lng });
            }}
            placeholder="Play Arena, HSR"
          />
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-ink-faint">Spots</label>
            <input type="number" min={2} max={50} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className={field} />
          </div>
          <div className="flex-1">
            <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wide text-ink-faint">Skill</label>
            <select value={skillLevel} onChange={(e) => setSkill(e.target.value)} className={`${field} capitalize`}>
              {SKILLS.map((s) => (
                <option key={s} value={s}>{s.replace("-", " ")}</option>
              ))}
            </select>
          </div>
        </div>
        <button
          onClick={() => setWomen((v) => !v)}
          className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-[15px] font-semibold ${
            womenOnly ? "border-rose bg-rose-soft text-rose" : "border-line-strong text-ink-soft"
          }`}
        >
          Women only
          <span className={`grid h-6 w-10 rounded-full p-0.5 transition-colors ${womenOnly ? "bg-rose" : "bg-surface-2"}`}>
            <span className={`size-5 rounded-full bg-white transition-transform ${womenOnly ? "translate-x-4" : ""}`} />
          </span>
        </button>
      </div>

      <button
        onClick={create}
        disabled={!valid || busy}
        className="press mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-mint py-3.5 font-bold text-white disabled:opacity-40"
        style={{ boxShadow: "var(--shadow-mint)" }}
      >
        {busy && <Loader2 size={17} className="animate-spin" />} Create plan
      </button>
    </div>
  );
}
