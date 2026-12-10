"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MapPin, Clock, Users, Repeat, CalendarDays, Map as MapIcon, List, Building2, ArrowUpRight, Plus } from "lucide-react";
import { SponsoredPlan } from "@/components/SponsoredPlan";
import { PlansMap } from "@/components/PlansMap";
import { CardSkeleton, Skeleton } from "@/components/Skeleton";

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

const EASE = [0.16, 1, 0.3, 1] as const;

export default function Plans() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [view, setView] = useState<"list" | "map">("list");
  // stable so PlansMap doesn't tear down and rebuild the map on every render
  const openPlan = useCallback((id: string) => router.push(`/meet/plans/${id}`), [router]);

  useEffect(() => {
    fetch("/api/meet/plans")
      .then((r) => r.json())
      .then((d) => setPlans(d.plans ?? []))
      .catch(() => setPlans([]));
  }, []);

  return (
    <div className="px-4 pt-4 pb-6">
      <h1 className="font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink">Plans this week</h1>
      <p className="mt-1.5 text-sm text-ink-soft">Real things happening near you. Jump in.</p>

      <div className="mt-4 space-y-3">
        <SponsoredPlan />
        <button
          onClick={() => router.push("/meet/spotlight")}
          className="press lift group flex w-full items-center gap-3 rounded-3xl border border-mint/30 bg-mint-soft p-3.5 text-left"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-mint text-white" style={{ boxShadow: "var(--shadow-mint)" }}>
            <Building2 size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[15px] font-semibold leading-tight text-ink">Spotlight in 3D</p>
            <p className="mt-0.5 text-[12.5px] text-ink-soft">Tour sponsored spots across the city</p>
          </div>
          <ArrowUpRight
            size={20}
            className="shrink-0 text-mint-deep transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </button>
      </div>

      {!plans ? (
        <div role="status" aria-label="Loading plans" className="mt-6 space-y-3">
          <Skeleton className="h-10 w-full rounded-full" />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : plans.length === 0 ? (
        <EmptyPlans onCreate={() => router.push("/meet/create")} />
      ) : (
        <>
          <div role="tablist" aria-label="View" className="mt-6 flex rounded-full border border-line bg-surface-2 p-1">
            {([
              { k: "list", label: "List", Icon: List },
              { k: "map", label: "Map", Icon: MapIcon },
            ] as const).map((t) => {
              const on = view === t.k;
              return (
                <button
                  key={t.k}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setView(t.k)}
                  className={`press relative flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-[13px] font-semibold transition-colors duration-200 ${
                    on ? "text-white" : "text-ink-soft"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="plans-view-pill"
                      className="absolute inset-0 rounded-full bg-mint"
                      style={{ boxShadow: "var(--shadow-mint)" }}
                      transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.35, bounce: 0.15 }}
                    />
                  )}
                  <span className="relative flex items-center gap-1.5">
                    <t.Icon size={15} /> {t.label}
                  </span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {view === "map" ? (
              <motion.div
                key="map"
                className="mt-4"
                initial={{ opacity: 0, y: reduce ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.25, ease: EASE }}
              >
                <PlansMap plans={plans} onPick={openPlan} />
              </motion.div>
            ) : (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.2 }}
              >
                <div className="stagger mt-4 space-y-3">
                  {plans.map((p) => (
                    // wrapper takes the stagger animation so .press/.lift keep control of the card's transform
                    <div key={p.id}>
                      <PlanCard p={p} onOpen={() => openPlan(p.id)} />
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}

function PlanCard({ p, onOpen }: { p: Plan; onOpen: () => void }) {
  const fill = p.capacity ? Math.min(1, p.going / p.capacity) : 0;
  return (
    <button
      onClick={onOpen}
      className="press lift block w-full rounded-3xl border border-line bg-surface p-4 text-left"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-mint-soft px-2.5 py-0.5 text-[11px] font-semibold text-mint-deep">{p.category}</span>
            {p.recurring && (
              <span className="flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                <Repeat size={10} /> Weekly
              </span>
            )}
            {p.womenOnly && <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[10px] font-semibold text-rose">Women only</span>}
          </div>
          <h3 className="mt-2 font-display text-lg font-semibold leading-tight text-ink">{p.title}</h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-soft">
            <Clock size={13} className="shrink-0 text-mint-deep" /> {p.when}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-soft">
            <MapPin size={13} className="shrink-0 text-mint-deep" /> <span className="truncate">{p.venue || p.neighborhood}</span>
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className={`tnum font-display text-2xl font-semibold leading-none text-mint-deep`}>{p.spotsLeft}</p>
          <p className="mt-1 text-[11px] font-semibold text-ink-faint">{p.spotsLeft === 1 ? "spot left" : "spots left"}</p>
        </div>
      </div>
      <div className="mt-3 border-t border-line pt-2.5">
        <div className="flex items-center gap-1.5 text-[12px] text-ink-soft">
          <Users size={13} /> <span className="tnum font-semibold text-ink">{p.going}</span> going
          {p.capacity > 0 && <span className="tnum ml-auto text-ink-faint">of {p.capacity}</span>}
        </div>
        {p.capacity > 0 && (
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full origin-left rounded-full bg-mint" style={{ transform: `scaleX(${fill})` }} />
          </div>
        )}
      </div>
    </button>
  );
}

function EmptyPlans({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="pop-in mt-6 flex flex-col items-center rounded-3xl border border-line bg-surface px-6 py-10 text-center" style={{ boxShadow: "var(--shadow-card)" }}>
      <div className="relative grid size-16 place-items-center">
        <span className="relative grid size-16 place-items-center rounded-full bg-mint-soft text-mint-deep">
          <CalendarDays size={28} />
        </span>
      </div>
      <h2 className="mt-5 font-display text-xl font-semibold text-ink">Nothing on the calendar yet</h2>
      <p className="mt-1.5 max-w-[28ch] text-sm text-ink-soft">Be the first. Post a plan and people nearby can jump in.</p>
      <button
        onClick={onCreate}
        className="press mt-5 flex items-center gap-1.5 rounded-full bg-mint px-5 py-2.5 text-[14px] font-semibold text-white"
        style={{ boxShadow: "var(--shadow-mint)" }}
      >
        <Plus size={16} /> Start a plan
      </button>
    </div>
  );
}
