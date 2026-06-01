"use client";

import Link from "next/link";
import useSWR from "swr";
import { useState } from "react";
import { Check, ChevronRight, Sparkles, X } from "lucide-react";
import { fetcher } from "@/lib/client";
import { cn } from "@/lib/utils";

type Stats = { profileComplete: number; joined: number; broughtFriend: boolean };

export function ActivationCard() {
  const { data } = useSWR<Stats>("/api/me/stats", fetcher);
  const [dismissed, setDismissed] = useState(false);
  if (!data || dismissed) return null;

  const steps = [
    { id: "profile", label: "Complete your profile", done: data.profileComplete >= 100, href: "/profile" },
    { id: "join", label: "Join your first Spot", done: data.joined > 0, href: "/spots" },
    { id: "friend", label: "Bring a friend (+1)", done: data.broughtFriend, href: "/spots" },
  ];
  const doneN = steps.filter((s) => s.done).length;
  if (doneN === steps.length) return null;
  const next = steps.find((s) => !s.done)!;

  return (
    <div className="mx-4 mt-4 rounded-2xl border border-coral/30 bg-coral-soft/40 p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
          <Sparkles size={15} className="text-coral" /> Get started — {doneN}/{steps.length}
        </span>
        <button onClick={() => setDismissed(true)} className="text-ink-faint" aria-label="Dismiss"><X size={15} /></button>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line-strong">
        <div className="h-full rounded-full bg-coral transition-all" style={{ width: `${(doneN / steps.length) * 100}%` }} />
      </div>
      <div className="mt-3 space-y-1.5">
        {steps.map((s) => (
          <Link key={s.id} href={s.href} className="flex items-center gap-2 text-sm">
            <span className={cn("grid size-5 place-items-center rounded-full", s.done ? "bg-green text-white" : "border border-line-strong text-transparent")}>
              <Check size={12} />
            </span>
            <span className={s.done ? "text-ink-faint line-through" : "font-semibold text-ink"}>{s.label}</span>
            {!s.done && s.id === next.id && <ChevronRight size={14} className="ml-auto text-coral" />}
          </Link>
        ))}
      </div>
    </div>
  );
}
