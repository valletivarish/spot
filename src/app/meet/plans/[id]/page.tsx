"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, MapPin, Clock, Repeat, Check, Users } from "lucide-react";

type Detail = {
  id: string;
  title: string;
  category: string;
  neighborhood: string;
  venue: string;
  when: string;
  durationMins: number;
  skillLevel: string;
  womenOnly: boolean;
  recurring: boolean;
  capacity: number;
  going: number;
  spotsLeft: number;
  imIn: boolean;
  attendees: { id: string; name: string; photo: string }[];
};

export default function PlanDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [p, setP] = useState<Detail | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/meet/plans/${id}`).then((r) => r.json()).then((d) => setP(d.error ? null : d)).catch(() => setP(null));
  }, [id]);

  async function toggle() {
    if (!p) return;
    setBusy(true);
    const next = !p.imIn;
    setP({ ...p, imIn: next, going: p.going + (next ? 1 : -1), spotsLeft: Math.max(0, p.spotsLeft + (next ? -1 : 1)) });
    try {
      await fetch(`/api/meet/plans/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: next ? "in" : "out" }),
      });
    } finally {
      setBusy(false);
    }
  }

  if (!p) {
    return (
      <div className="grid h-[70dvh] place-items-center">
        <Loader2 className="animate-spin text-mint" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-3">
      <button onClick={() => router.back()} className="press mb-3 grid size-9 place-items-center rounded-full bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-card)" }}>
        <ArrowLeft size={18} />
      </button>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-mint-soft px-2.5 py-0.5 text-[11px] font-bold text-mint-deep">{p.category}</span>
        {p.recurring && (
          <span className="flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
            <Repeat size={10} /> Weekly
          </span>
        )}
        {p.womenOnly && <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[10px] font-semibold text-rose">Women only</span>}
      </div>

      <h1 className="mt-2.5 font-display text-[1.7rem] font-semibold leading-tight tracking-tight text-ink">{p.title}</h1>

      <div className="mt-4 space-y-2.5 rounded-3xl border border-line bg-surface p-4" style={{ boxShadow: "var(--shadow-card)" }}>
        <p className="flex items-center gap-2.5 text-[14px] text-ink">
          <Clock size={16} className="text-mint-deep" /> {p.when} <span className="text-ink-faint">{`· ${p.durationMins} min`}</span>
        </p>
        <p className="flex items-center gap-2.5 text-[14px] text-ink">
          <MapPin size={16} className="text-mint-deep" /> {p.venue || p.neighborhood}
        </p>
        <p className="flex items-center gap-2.5 text-[14px] capitalize text-ink">
          <Users size={16} className="text-mint-deep" /> {p.skillLevel}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between rounded-3xl border border-line bg-surface p-4">
        <div>
          <p className="tnum font-display text-2xl font-semibold text-mint-deep">{p.spotsLeft}</p>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">spots left</p>
        </div>
        <div className="flex -space-x-2">
          {p.attendees.slice(0, 6).map((a) => (
            <img key={a.id} src={a.photo} alt={a.name} title={a.name} className="size-9 rounded-full border-2 border-surface object-cover" />
          ))}
          {p.going > 6 && (
            <span className="grid size-9 place-items-center rounded-full border-2 border-surface bg-surface-2 text-[11px] font-bold text-ink-soft">
              +{p.going - 6}
            </span>
          )}
        </div>
      </div>

      <button
        onClick={toggle}
        disabled={busy}
        className={`press mt-4 w-full rounded-2xl py-3.5 text-center font-bold disabled:opacity-60 ${
          p.imIn ? "border border-mint bg-mint-soft text-mint-deep" : "bg-mint text-white"
        }`}
        style={p.imIn ? undefined : { boxShadow: "var(--shadow-mint)" }}
      >
        {p.imIn ? (
          <span className="flex items-center justify-center gap-1.5">
            <Check size={17} /> You are in
          </span>
        ) : (
          "Save my spot"
        )}
      </button>
    </div>
  );
}
