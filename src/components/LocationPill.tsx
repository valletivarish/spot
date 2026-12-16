"use client";

import { useEffect, useState, useCallback } from "react";
import { MapPin, Loader2, LocateFixed } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { locateMe } from "@/lib/locate";

const swap = { initial: { opacity: 0, scale: 0.9 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.9 }, transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] as const } };

export function LocationPill() {
  const [place, setPlace] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/me/profile")
      .then((r) => r.json())
      .then((d) => setPlace(d?.neighborhood || d?.city || ""))
      .catch(() => {});
  }, []);

  const detect = useCallback((reloadOnChange: boolean) => {
    setBusy(true);
    locateMe()
      .then(({ neighborhood }) =>
        setPlace((prev) => {
          if (reloadOnChange && prev && neighborhood !== prev) setTimeout(() => window.location.reload(), 250);
          return neighborhood;
        }),
      )
      .catch(() => {})
      .finally(() => setBusy(false));
  }, []);

  // Take the real device location once, automatically, then on demand.
  useEffect(() => {
    // deferred out of the effect body so detect()'s setState doesn't run synchronously in it
    const t = setTimeout(() => {
      if (localStorage.getItem("spot_geo_done")) return;
      localStorage.setItem("spot_geo_done", "1");
      detect(true);
    }, 0);
    return () => clearTimeout(t);
  }, [detect]);

  return (
    <button
      onClick={() => detect(true)}
      aria-busy={busy}
      className="press inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] font-semibold"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <span className="grid size-[13px] place-items-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={busy ? "busy" : "pin"} {...swap} className="grid">
            {busy ? <Loader2 size={13} className="animate-spin text-mint-deep" /> : <MapPin size={13} className="text-mint-deep" />}
          </motion.span>
        </AnimatePresence>
      </span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={place || "none"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }} className={place ? "text-ink" : "text-ink-soft"}>
          {place || "Set your location"}
        </motion.span>
      </AnimatePresence>
      <LocateFixed size={12} className="text-ink-faint" />
    </button>
  );
}
