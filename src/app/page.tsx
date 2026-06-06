"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Heart, Users, ArrowUpRight } from "lucide-react";

const SIDES = [
  {
    mode: "dating",
    href: "/dating",
    kicker: "Dating",
    title: "Meet someone",
    line: "One profile at a time. People near you, worth the evening.",
    photo: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=2160&q=80",
    Icon: Heart,
    accent: "rose",
  },
  {
    mode: "meet",
    href: "/meet",
    kicker: "Friends",
    title: "Find your people",
    line: "Plans, groups and new faces around your neighborhood.",
    photo: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=2160&q=80",
    Icon: Users,
    accent: "mint",
  },
] as const;

export default function Entry() {
  const router = useRouter();
  const [city, setCity] = useState("");

  useEffect(() => {
    fetch("/api/me/profile")
      .then((r) => {
        if (!r.ok) {
          router.replace("/welcome");
          return null;
        }
        return r.json();
      })
      .then((d) => d?.city && setCity(d.city))
      .catch(() => {});
  }, [router]);

  async function choose(mode: string, href: string) {
    try {
      await fetch("/api/me/mode", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode }),
      });
    } catch {
      /* best-effort; the destination handles auth */
    }
    router.push(href);
  }

  return (
    <main className="relative z-10 flex min-h-dvh flex-col px-5 pb-7 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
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
        {city && <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-ink-faint">{city}</span>}
      </motion.header>

      <motion.h1
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        className="mt-7 max-w-[18ch] font-display text-[2.6rem] font-light leading-[1.02] tracking-tight text-ink text-balance"
      >
        Two sides of
        <br />
        your <span className="italic text-rose">city</span>.
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.2 }}
        className="mt-3 max-w-[30ch] text-[15px] leading-relaxed text-ink-soft"
      >
        Pick where you are tonight. You can switch any time.
      </motion.p>

      <div className="mt-6 flex flex-1 flex-col gap-3.5">
        {SIDES.map((s, i) => {
          const isRose = s.accent === "rose";
          return (
            <motion.button
              key={s.mode}
              onClick={() => choose(s.mode, s.href)}
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.28 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              whileTap={{ scale: 0.985 }}
              className="group relative flex-1 overflow-hidden rounded-[var(--radius-card)] text-left"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <img
                src={s.photo}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-active:scale-105"
              />
              <div className="photo-scrim absolute inset-0" />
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
                  className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur"
                  style={{ background: isRose ? "rgba(255,71,111,0.85)" : "rgba(31,182,115,0.85)" }}
                >
                  <s.Icon size={12} strokeWidth={2.5} />
                  {s.kicker}
                </span>
                <h2 className="mt-3 font-display text-[2rem] font-normal leading-none text-white">{s.title}</h2>
                <p className="mt-2 max-w-[26ch] text-[13.5px] leading-snug text-white/85">{s.line}</p>

                <span className="absolute right-5 top-5 grid size-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition-colors group-active:bg-white/25">
                  <ArrowUpRight size={20} />
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.6 }}
        className="mt-5 text-center text-[12px] text-ink-faint"
      >
        Same account. Same city. Two ways to show up.
      </motion.p>
    </main>
  );
}
