"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Gift, X } from "lucide-react";
import type { Perk } from "@/lib/perks";

type Found = { perk: Perk & { m: number }; plan: { id: string; title: string; venue: string; startAt: string } };

const HIDE_KEY = "spot_perk_hidden"; // offer id -> hidden until (ms)
const HIDE_FOR = 3 * 864e5;

function hiddenUntil(id: string): number {
  try {
    return Number(JSON.parse(localStorage.getItem(HIDE_KEY) ?? "{}")[id] ?? 0);
  } catch {
    return 0;
  }
}

function hide(id: string) {
  try {
    const all = JSON.parse(localStorage.getItem(HIDE_KEY) ?? "{}") as Record<string, number>;
    const now = Date.now();
    // forget old entries while we're here
    const kept = Object.fromEntries(Object.entries(all).filter(([, t]) => t > now));
    localStorage.setItem(HIDE_KEY, JSON.stringify({ ...kept, [id]: now + HIDE_FOR }));
  } catch {}
}

/**
 * The sponsor slot on Home, done gently: it only appears when a partner has a perk within
 * walking distance of a plan you're already going to, says why it's here, and goes away
 * for three days with one tap. No plan nearby, no perk: nothing is shown.
 */
export function PlanPerk() {
  const [found, setFound] = useState<Found | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    fetch("/api/meet/perks?forPlans=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.perk && hiddenUntil(d.perk.id) < Date.now() && setFound(d))
      .catch(() => {});
  }, []);

  const day = found ? new Date(found.plan.startAt).toLocaleDateString("en-IN", { weekday: "short" }) : "";
  const walk = found ? (found.perk.m < 1000 ? `${Math.max(50, Math.round(found.perk.m / 50) * 50)} m` : `${(found.perk.m / 1000).toFixed(1)} km`) : "";

  return (
    <AnimatePresence>
      {found && (
        <motion.aside
          aria-label="Partner perk near your plan"
          initial={{ opacity: 0, y: reduce ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0, marginTop: 0, transition: { duration: 0.2 } }}
          className="mx-4"
        >
          <div className="relative flex items-center gap-3 overflow-hidden rounded-3xl border border-[#f5d98a] bg-[#fffaf0] p-3 pr-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img loading="lazy" decoding="async" src={found.perk.photo} alt="" className="size-14 shrink-0 rounded-2xl object-cover" />
            <Link href={`/meet/perks/${found.perk.id}`} className="min-w-0 flex-1">
              <span className="flex items-center gap-1 text-[11.5px] font-semibold text-[#8a5a00]">
                <Gift size={12} /> Near your {day} plan · Partner perk
              </span>
              <span className="mt-0.5 block text-[14.5px] font-semibold leading-snug text-ink">{found.perk.title}</span>
              <span className="block truncate text-[12.5px] text-ink-soft">
                {found.perk.business.name}, {walk} from {found.plan.venue || found.plan.title}
              </span>
            </Link>
            <button
              onClick={() => {
                hide(found.perk.id);
                setFound(null);
              }}
              aria-label="Hide this perk for 3 days"
              className="press absolute right-2 top-2 grid size-8 place-items-center rounded-full text-ink-faint"
            >
              <X size={16} />
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
