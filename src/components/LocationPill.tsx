"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { MapPin, Loader2, LocateFixed } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { locateMe } from "@/lib/locate";
import { useProfile } from "@/app/meet/profile";

const swap = { initial: { opacity: 0, scale: 0.9 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.9 }, transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] as const } };

export function LocationPill() {
  const [found, setFound] = useState(""); // what the device location said, once asked
  const [busy, setBusy] = useState(false);

  const [err, setErr] = useState("");

  const shown = useRef("");
  const detect = useCallback((reloadOnChange: boolean) => {
    setBusy(true);
    setErr("");
    locateMe()
      .then(({ neighborhood }) => {
        if (reloadOnChange && shown.current && neighborhood !== shown.current) setTimeout(() => window.location.reload(), 250);
        setFound(neighborhood);
      })
      .catch((e: Error) => setErr(e.message))
      .finally(() => setBusy(false));
  }, []);

  const { profile, loaded } = useProfile();
  const place = found || profile?.neighborhood || profile?.city || "";
  useEffect(() => {
    shown.current = place;
  }, [place]);
  useEffect(() => {
    if (!loaded || place || localStorage.getItem("spot_geo_done")) return;
    // Take the real device location once, automatically, only when no city is set yet.
    const t = setTimeout(() => {
      localStorage.setItem("spot_geo_done", "1");
      detect(true);
    });
    return () => clearTimeout(t);
  }, [loaded, place, detect]);

  return (
    <span className="relative">
    <button
      onClick={() => detect(true)}
      disabled={busy}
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
    {err && (
      <span role="alert" className="absolute right-0 top-full z-20 mt-1.5 w-56 rounded-2xl bg-ink px-3 py-2 text-[12.5px] font-medium leading-snug text-bg" style={{ boxShadow: "var(--shadow-pop)" }}>
        {err}
      </span>
    )}
    </span>
  );
}
