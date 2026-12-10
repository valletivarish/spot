"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, MapPin, Clock, Users, Repeat, CalendarDays, Map as MapIcon, List, Building2, ArrowUpRight } from "lucide-react";
import { SponsoredPlan } from "@/components/SponsoredPlan";
import { PlansMap } from "@/components/PlansMap";

type Plan = {
  id: string;
  title: string;
  category: string;
  neighborhood: string;
  venue: string;
  when: string;
  going: number;
  capacity: number;
  spotsLeft: number;
  womenOnly: boolean;
  recurring: boolean;
  lat: number | null;
  lng: number | null;
};

export default function Plans() {
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [view, setView] = useState<"list" | "map">("list");

  useEffect(() => {
    fetch("/api/meet/plans")
      .then((r) => r.json())
      .then((d) => setPlans(d.plans ?? []))
      .catch(() => setPlans([]));
  }, []);

  if (!plans) {
    return (
      <div className="grid h-[70dvh] place-items-center">
        <Loader2 className="animate-spin text-mint" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-4">
      <h1 className="font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink">Plans this week</h1>
      <p className="mt-1.5 text-sm text-ink-soft">Real things happening near you. Jump in.</p>
      <div className="mt-4" />
      <SponsoredPlan />

      <button
        onClick={() => router.push("/meet/spotlight")}
        className="press mt-3 flex w-full items-center gap-3 rounded-3xl border border-mint/30 bg-mint-soft p-3.5 text-left"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-mint text-white">
          <Building2 size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[15px] font-semibold leading-tight text-ink">Spotlight in 3D</p>
          <p className="mt-0.5 text-[12.5px] text-ink-soft">Tour sponsored spots across the city</p>
        </div>
        <ArrowUpRight size={20} className="shrink-0 text-mint-deep" />
      </button>

      {plans.length > 0 && (
        <div className="mt-4 flex gap-2">
          {([
            { k: "list", label: "List", Icon: List },
            { k: "map", label: "Map", Icon: MapIcon },
          ] as const).map((t) => (
            <button
              key={t.k}
              onClick={() => setView(t.k)}
              className={`press flex flex-1 items-center justify-center gap-1.5 rounded-full border py-2 text-[13px] font-bold transition-colors ${
                view === t.k ? "border-mint bg-mint text-white" : "border-line-strong text-ink-soft"
              }`}
            >
              <t.Icon size={15} /> {t.label}
            </button>
          ))}
        </div>
      )}

      {plans.length === 0 ? (
        <div className="mt-10 grid place-items-center rounded-3xl border border-line bg-surface py-16 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-mint-soft text-mint-deep">
            <CalendarDays size={26} />
          </span>
          <h2 className="mt-4 font-display text-xl font-semibold text-ink">Nothing on the calendar yet</h2>
          <p className="mt-1.5 max-w-[26ch] text-sm text-ink-soft">New plans show up here as people post them.</p>
        </div>
      ) : view === "map" ? (
        <div className="mt-4">
          <PlansMap plans={plans} onPick={(id) => router.push(`/meet/plans/${id}`)} />
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {plans.map((p, idx) => (
            <motion.button
              key={p.id}
              onClick={() => router.push(`/meet/plans/${p.id}`)}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.4), ease: [0.16, 1, 0.3, 1] }}
              className="press block w-full rounded-3xl border border-line bg-surface p-4 text-left"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-mint-soft px-2.5 py-0.5 text-[11px] font-bold text-mint-deep">{p.category}</span>
                    {p.recurring && (
                      <span className="flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                        <Repeat size={10} /> Weekly
                      </span>
                    )}
                    {p.womenOnly && <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[10px] font-semibold text-rose">Women only</span>}
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold leading-tight text-ink">{p.title}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-soft">
                    <Clock size={13} className="text-mint-deep" /> {p.when}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-soft">
                    <MapPin size={13} className="text-mint-deep" /> {p.venue || p.neighborhood}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tnum font-display text-2xl font-semibold leading-none text-mint-deep">{p.spotsLeft}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">spots left</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 border-t border-line pt-2.5 text-[12px] text-ink-soft">
                <Users size={13} /> <span className="tnum font-semibold text-ink">{p.going}</span> going
              </div>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}
