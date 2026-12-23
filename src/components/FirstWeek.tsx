"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, X } from "lucide-react";
import { firstWeekSteps, type FirstWeekStep } from "@/lib/newcomer";
import { haptic } from "@/lib/haptics";

const HIDDEN = "spot_first_week_hidden";

/** For people new to the city: three small steps to a life here, ticked off from what they actually did. */
export function FirstWeek() {
  const [steps, setSteps] = useState<FirstWeekStep[] | null>(null);
  const [city, setCity] = useState("");

  useEffect(() => {
    if (localStorage.getItem(HIDDEN)) return;
    fetch("/api/meet/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d?.newcomer) return;
        const s = firstWeekSteps({ groupsJoined: d.groupsJoined ?? 0, plansJoined: d.plansJoined ?? 0, friendCount: d.friendCount ?? 0 });
        if (s.every((x) => x.done)) return;
        setCity(d.city || "the city");
        setSteps(s);
      })
      .catch(() => {});
  }, []);

  if (!steps) return null;
  const done = steps.filter((s) => s.done).length;
  const nextUp = steps.find((s) => !s.done);

  return (
    <section aria-label="Your first weeks" className="rise mx-4 mt-5 rounded-[28px] border border-line bg-surface p-4" style={{ boxShadow: "var(--shadow-card)" }}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wide text-mint-deep">New to {city}</p>
          <h2 className="mt-0.5 font-display text-[21px] font-semibold leading-tight text-ink">Your first weeks here</h2>
        </div>
        <button
          aria-label="Hide this"
          onClick={() => {
            haptic("tick");
            localStorage.setItem(HIDDEN, "1");
            setSteps(null);
          }}
          className="press -mr-1 -mt-1 grid size-9 place-items-center rounded-full text-ink-faint"
        >
          <X size={17} />
        </button>
      </div>
      <div className="mt-3 flex gap-1.5" aria-label={`${done} of ${steps.length} done`}>
        {steps.map((s) => (
          <span key={s.id} className={`h-1.5 flex-1 rounded-full ${s.done ? "bg-mint" : "bg-mint/20"}`} />
        ))}
      </div>
      <ol className="mt-3 space-y-1">
        {steps.map((s) => (
          <li key={s.id}>
            <Link href={s.href} className={`press flex items-center gap-3 rounded-2xl px-2 py-2.5 ${s === nextUp ? "bg-mint-soft" : ""}`}>
              <span className={`grid size-7 shrink-0 place-items-center rounded-full ${s.done ? "bg-mint text-white" : "border-2 border-mint/40"}`}>
                {s.done && <Check size={14} strokeWidth={3} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-[14.5px] font-semibold ${s.done ? "text-ink-faint line-through" : "text-ink"}`}>{s.title}</span>
                {s === nextUp && <span className="block text-[12.5px] text-ink-soft">{s.line}</span>}
              </span>
              {!s.done && <ChevronRight size={16} className="shrink-0 text-ink-faint" />}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
