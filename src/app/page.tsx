"use client";

import { useState, useEffect } from "react";
import { endStaleSession } from "@/lib/staleSession";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { Heart, Users, ArrowUpRight } from "lucide-react";
import { switchWorld } from "@/lib/worldSwitch";

const SIDES = [
  {
    mode: "dating",
    href: "/dating",
    kicker: "Dating",
    title: "Meet someone",
    line: "One profile at a time. People near you, worth the evening.",
    photo: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=1000&q=80",
    Icon: Heart,
    accent: "rose",
  },
  {
    mode: "meet",
    href: "/meet",
    kicker: "Friends",
    title: "Find your people",
    line: "Plans, groups and new faces around your neighborhood.",
    photo: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1000&q=80",
    Icon: Users,
    accent: "mint",
  },
] as const;

const EASE = [0.16, 1, 0.3, 1] as const;
// one timeline for the whole reveal: header, headline words, line, doors, footer (~560ms of starts)
const rise: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: (d: number) => ({ opacity: 1, y: 0, transition: { duration: 0.55, delay: d, ease: EASE } }),
};
const HEADLINE = ["Two", "sides", "of", "\n", "your", "city."];

export default function Entry() {
  const router = useRouter();
  const [city, setCity] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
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

  function choose(mode: "meet" | "dating", el: HTMLElement) {
    setChosen(mode);
    switchWorld(mode, el, router, true);
  }

  return (
    <main className="relative z-10 flex min-h-dvh flex-col px-5 pb-7 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <motion.header
        variants={v}
        initial="hidden"
        animate="show"
        custom={0}
        className="flex items-center justify-between"
      >
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-full bg-rose text-white">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 2C8 2 5 5 5 9c0 5.2 7 11 7 11s7-5.8 7-11c0-4-3-7-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
            </svg>
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-ink">Spot</span>
        </div>
        {city && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="text-[13px] font-medium text-ink-faint">{city}</motion.span>}
      </motion.header>

      <h1 className="mt-8 max-w-[18ch] font-display text-[2.6rem] font-light leading-[1.02] tracking-tight text-ink">
        {HEADLINE.map((w, i) =>
          w === "\n" ? (
            <br key={i} />
          ) : (
            <motion.span
              key={i}
              variants={v}
              initial="hidden"
              animate="show"
              custom={0.06 + i * 0.04}
              className={`mr-[0.22em] inline-block ${w === "city." ? "italic text-rose" : ""}`}
            >
              {w === "city." ? <>city<span className="not-italic text-ink">.</span></> : w}
            </motion.span>
          ),
        )}
      </h1>
      <motion.p
        variants={v}
        initial="hidden"
        animate="show"
        custom={0.24}
        className="mt-3 max-w-[30ch] text-[15px] leading-relaxed text-ink-soft"
      >
        Pick where you are tonight. You can switch any time.
      </motion.p>

      {failed && (
        <div role="alert" className="mt-5 rounded-3xl bg-surface px-5 py-4" style={{ boxShadow: "var(--shadow-card)" }}>
          <p className="text-[14px] font-semibold text-ink">Couldn&apos;t load your profile</p>
          <p className="mt-0.5 text-[13px] text-ink-soft">Check your connection. You can still pick a side.</p>
          <button onClick={() => setTries((n) => n + 1)} className="press mt-3 inline-flex h-10 items-center rounded-full bg-mint px-4 text-[13.5px] font-semibold text-white">
            Try again
          </button>
        </div>
      )}

      <div className="mt-6 flex flex-1 flex-col gap-3.5">
        {SIDES.map((s, i) => {
          const isRose = s.accent === "rose";
          return (
            <motion.button
              key={s.mode}
              onClick={(e) => choose(s.mode, e.currentTarget)}
              disabled={chosen !== null}
              variants={v}
              initial="hidden"
              animate={chosen && chosen !== s.mode ? { opacity: 0.35, scale: 0.97, transition: { duration: 0.3, ease: EASE } } : "show"}
              custom={0.3 + i * 0.09}
              whileHover={reduce ? undefined : { y: -4, transition: { duration: 0.3, ease: EASE } }}
              whileTap={reduce ? undefined : { scale: 0.975, transition: { duration: 0.12 } }}
              className="group relative flex-1 overflow-hidden rounded-[var(--radius-card)] text-left outline-none transition-shadow duration-300 focus-visible:ring-2 focus-visible:ring-ink/60"
              style={{ boxShadow: chosen === s.mode ? (isRose ? "var(--shadow-rose)" : "var(--shadow-mint)") : "var(--shadow-card)" }}
            >
              <img
                src={s.photo}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.04] group-active:scale-105"
              />
              <div className="photo-scrim absolute inset-0" />
              {/* the text sits on any photo: a strong bottom scrim keeps it at 4.5:1 or better */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/60 via-45% to-transparent to-75%" />
              <div
                className="absolute inset-0 mix-blend-soft-light opacity-40"
                style={{ background: isRose ? "var(--rose)" : "var(--mint)" }}
              />
              <div
                className="absolute inset-0 rounded-[var(--radius-card)] ring-1 ring-inset"
                style={{ boxShadow: `inset 0 0 0 1px ${isRose ? "rgba(255,71,111,0.45)" : "rgba(61,220,145,0.4)"}` }}
              />

              <div className="relative flex h-full flex-col justify-end p-5">
                <span
                  className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold text-white"
                  style={{ background: isRose ? "var(--rose)" : "#0a8447" }}
                >
                  <s.Icon size={12} strokeWidth={2.5} />
                  {s.kicker}
                </span>
                <h2 className="mt-3 font-display text-[2rem] font-normal leading-none text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.6),0_2px_16px_rgba(0,0,0,0.5)]">{s.title}</h2>
                <p className="mt-2 max-w-[26ch] text-[14px] leading-snug text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.7),0_1px_10px_rgba(0,0,0,0.5)]">{s.line}</p>

                <span className="absolute right-5 top-5 grid size-11 place-items-center rounded-full bg-black/25 text-white ring-1 ring-inset ring-white/25 backdrop-blur-md transition-[transform,background-color] duration-300 ease-[var(--ease-out)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:bg-white/25 group-active:bg-white/30">
                  <ArrowUpRight size={20} />
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      <motion.p
        variants={v}
        initial="hidden"
        animate="show"
        custom={0.5}
        className="mt-5 text-center text-[12px] text-ink-faint"
      >
        One profile for both. Switch any time from the top bar.
      </motion.p>
    </main>
  );
}
