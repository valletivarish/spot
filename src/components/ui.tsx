"use client";

// Shared building blocks for the redesign. Use these instead of local copies.

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { whenLabel, type WhenTone } from "@/lib/when";

const EASE = [0.16, 1, 0.3, 1] as const;

/** A number that rolls to its new value (old slides out, new slides in from the direction of change). */
export function Tick({ n, className = "" }: { n: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className={`tnum relative inline-flex overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={n}
          initial={reduce ? { opacity: 0 } : { y: "70%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { y: "-70%", opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
        >
          {n}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Pulsing dot for things that are genuinely live. Spot's signature detail: use it only for live state. */
export function LiveDot({ className = "bg-mint" }: { className?: string }) {
  return (
    <span className="relative inline-flex size-2 shrink-0">
      <span className={`pulse-ring absolute inline-flex size-full rounded-full opacity-70 ${className}`} />
      <span className={`relative inline-flex size-2 rounded-full ${className}`} />
    </span>
  );
}

/** Overlapping faces: social proof. Shows up to `max` photos and a +N chip. */
export function Avatars({
  photos,
  total,
  max = 4,
  size = 28,
  ring = "ring-surface",
}: {
  photos: string[];
  total?: number;
  max?: number;
  size?: number;
  ring?: string;
}) {
  const shown = photos.slice(0, max);
  const extra = (total ?? photos.length) - shown.length;
  return (
    <span className="flex items-center">
      {shown.map((p, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={p + i}
          src={p}
          alt=""
          className={`rounded-full object-cover ring-2 ${ring}`}
          style={{ width: size, height: size, marginLeft: i ? -size * 0.32 : 0, zIndex: shown.length - i }}
        />
      ))}
      {extra > 0 && (
        <span
          className={`tnum grid place-items-center rounded-full bg-surface-2 px-1.5 text-[11px] font-semibold text-ink-soft ring-2 ${ring}`}
          style={{ minWidth: size, height: size, marginLeft: -size * 0.32 }}
        >
          +{extra}
        </span>
      )}
    </span>
  );
}

const TONE: Record<WhenTone, string> = {
  live: "bg-mint text-white",
  soon: "bg-ember/15 text-[#b45309]",
  today: "bg-mint-soft text-mint-deep",
  later: "bg-surface-2 text-ink-soft",
  past: "bg-surface-2 text-ink-faint",
};

/** Time-aware chip: "Live now" (pulsing), "Starts in 40 min", "Tonight 8 pm", "Sat 6 am". */
export function WhenChip({ start, durationMins = 90, className = "" }: { start: string | Date; durationMins?: number; className?: string }) {
  const w = whenLabel(start, durationMins);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${TONE[w.tone]} ${className}`}>
      {w.tone === "live" && <LiveDot className="bg-white" />}
      {w.label}
    </span>
  );
}

/** Section title with an optional "See all" link. */
export function SectionHeader({ title, href, action = "See all", icon }: { title: string; href?: string; action?: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3 px-4">
      <h2 className="flex min-w-0 items-center gap-2 font-display text-[22px] font-semibold leading-none text-ink">
        {icon}
        {title}
      </h2>
      {href && (
        <Link href={href} className="press -mr-1 flex min-h-8 shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full px-2 text-[13px] font-semibold text-mint-deep">
          {action}
          <ChevronRight size={15} />
        </Link>
      )}
    </div>
  );
}
