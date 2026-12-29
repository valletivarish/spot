"use client";

import { useState, useEffect, useRef } from "react";
import { endStaleSession } from "@/lib/staleSession";
import { useRouter } from "next/navigation";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo, type Variants } from "framer-motion";
import { ArrowRight, ChevronsUpDown } from "lucide-react";
import { CityBlock } from "@/components/CityBlock";
import { switchWorld } from "@/lib/worldSwitch";

const EASE = [0.16, 1, 0.3, 1] as const;
const rise: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: (d: number) => ({ opacity: 1, y: 0, transition: { duration: 0.55, delay: d, ease: EASE } }),
};

const SPRING = { type: "spring", duration: 0.5, bounce: 0.2 } as const;

function Go({ className }: { className: string }) {
  return (
    <span className={`grid size-12 shrink-0 place-items-center rounded-full text-white ring-offset-4 transition-transform duration-300 ease-[var(--ease-out)] group-focus-visible:ring-2 group-active:scale-90 ${className}`}>
      <ArrowRight size={21} aria-hidden />
    </span>
  );
}

export default function Entry() {
  const router = useRouter();
  const [city, setCity] = useState("");
  const [chosen, setChosen] = useState(false);
  const reduce = useReducedMotion();
  const v = reduce ? { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.2 } } } : rise;

  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    fetch("/api/me/profile")
      .then((r) => {
        if (r.status === 401) {
          endStaleSession();
          return null;
        }
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => {
        setFailed(false);
        // someone who quit onboarding half way finishes it first (no name or no city yet)
        if (d && (!String(d.name ?? "").trim() || !d.city)) return router.replace("/onboarding");
        // Spot is friends first: unless you chose Dating, there's only one side, so go straight there
        if (d && d.datingStatus !== "on") return router.replace("/meet");
        if (d?.city) setCity(d.city);
      })
      .catch(() => setFailed(true));
  }, [router, tries]);

  // the whole city slides: down brings in more day, up brings in more night
  const y = useMotionValue(0);
  const headerOpacity = useTransform(y, [-70, -10], [0, 1]); // rooftops slide up behind it
  const day = useRef<HTMLButtonElement>(null);
  const night = useRef<HTMLButtonElement>(null);
  const dragged = useRef(false);

  function choose(mode: "meet" | "dating") {
    if (chosen) return;
    setChosen(true);
    if (!reduce) animate(y, (mode === "meet" ? 1 : -1) * innerHeight * 0.5, { duration: 0.55, ease: [0.32, 0.72, 0, 1] });
    switchWorld(mode, mode === "meet" ? day.current : night.current, router, true);
  }
  function drop(_: unknown, { offset, velocity }: PanInfo) {
    const go = Math.abs(offset.y) > 90 || Math.abs(velocity.y) > 600;
    if (go) choose(offset.y > 0 ? "meet" : "dating");
    else animate(y, 0, SPRING);
  }
  // letting go of a slide also fires a click on the half under the finger: that one doesn't count
  const tap = (mode: "meet" | "dating") => {
    if (!dragged.current) choose(mode);
  };

  const half = "group relative flex w-full min-h-0 flex-1 basis-0 flex-col !outline-none";
  const word = "font-display text-[clamp(2.75rem,8.2dvh,4.25rem)] leading-none tracking-[-0.03em]";

  return (
    <main className="relative z-10 h-dvh min-h-[500px] overflow-hidden">
      <motion.div
        drag={chosen ? false : "y"}
        dragMomentum={false}
        style={{ y }}
        onPointerDownCapture={() => { dragged.current = false; }}
        onDragStart={() => { dragged.current = true; }}
        onDragEnd={drop}
        className="flex h-full cursor-grab select-none flex-col active:cursor-grabbing"
      >
        <button ref={day} onClick={() => tap("meet")} disabled={chosen} data-side="day" className={`theme-day ${half} text-left text-ink`}>
          {/* the sky carries on past the screen, so sliding never runs out of it */}
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-[210%] bg-[linear-gradient(to_top,#bfe8d0,#eef2ee_46%)]" />
          <motion.span variants={v} initial="hidden" animate="show" custom={0.05} className="relative block px-5 pt-[calc(max(1.25rem,env(safe-area-inset-top))+2.75rem)]">
            <span className="flex items-center gap-4">
              <span className={word}>Friends</span>
              <Go className="mt-1 bg-mint ring-mint ring-offset-bg group-hover:translate-x-1" />
            </span>
            <span className="mt-1.5 block text-[15px] text-ink-soft">Plans and groups near you</span>
          </motion.span>
          <span className="pointer-events-none relative mt-2 block min-h-0 w-full flex-1">
            <CityBlock className="absolute inset-0 size-full" />
          </span>
        </button>

        <button ref={night} onClick={() => tap("dating")} disabled={chosen} data-side="night" className={`${half} text-right`}>
          <span aria-hidden className="absolute inset-x-0 top-0 h-[210%] bg-[linear-gradient(to_bottom,#4a1726,#120d0c_46%)]" />
          <span className="pointer-events-none relative mb-2 block min-h-0 w-full flex-1">
            <CityBlock night className="absolute inset-0 size-full" />
          </span>
          <motion.span variants={v} initial="hidden" animate="show" custom={0.12} className="relative block px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
            <span className="flex items-center justify-end gap-4">
              <Go className="mt-1 bg-rose ring-rose ring-offset-bg group-hover:translate-x-1" />
              <span className={`${word} text-ink`}>Dating</span>
            </span>
            <span className="mt-1.5 block text-[15px] text-ink-soft">One person at a time</span>
          </motion.span>
        </button>

        {/* the street, where day turns into night, and the thing you hold to slide it */}
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-[#120d0c]" />
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 grid -translate-y-1/2 place-items-center">
          <span className="city-nudge inline-flex h-9 items-center gap-1.5 rounded-full bg-[#120d0c] pl-2.5 pr-3.5 text-[13px] font-semibold text-[#f8f1ea] ring-[3px] ring-[#f8f1ea]">
            <ChevronsUpDown size={16} />
            Slide or tap
          </span>
        </span>
      </motion.div>

      <motion.header style={{ opacity: headerOpacity }} className="theme-day pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] text-ink">
        <h1 className="sr-only">Choose Friends or Dating</h1>
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-full bg-rose text-white">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 2C8 2 5 5 5 9c0 5.2 7 11 7 11s7-5.8 7-11c0-4-3-7-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
            </svg>
          </span>
          <span className="font-display text-xl font-semibold tracking-tight">Spot</span>
        </div>
        {city && <span className="rise text-[13px] font-medium text-ink-soft">{city}</span>}
      </motion.header>

      {failed && (
        <div role="alert" className="theme-day absolute inset-x-5 top-16 z-20 rounded-3xl bg-surface px-5 py-4 text-ink" style={{ boxShadow: "var(--shadow-card)" }}>
          <p className="text-[14px] font-semibold">Couldn&apos;t load your profile</p>
          <p className="mt-0.5 text-[13px] text-ink-soft">Check your connection. You can still pick a side.</p>
          <button onClick={() => setTries((n) => n + 1)} className="press mt-3 inline-flex h-10 items-center rounded-full bg-mint px-4 text-[13.5px] font-semibold text-white">
            Try again
          </button>
        </div>
      )}
    </main>
  );
}
