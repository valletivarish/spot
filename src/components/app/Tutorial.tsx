"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Users, Radio, UserPlus, ArrowRight, X } from "lucide-react";
import { SpotPin } from "@/components/ui/SpotPin";
import { Button } from "@/components/ui/Button";

const KEY = "spot-tour-v1";

const STEPS = [
  {
    icon: <SpotPin size={34} />,
    title: "Welcome to Spot",
    body: "Real plans with real people nearby — not another feed to scroll. Here's the 20-second tour.",
    tint: "bg-coral-soft text-coral",
  },
  {
    icon: <MapPin size={30} />,
    title: "Find your spots",
    body: "Discover activities happening around you — tap a card, save your spot, and the reminders handle the rest.",
    tint: "bg-coral-soft text-coral-ink",
  },
  {
    icon: <Users size={30} />,
    title: "Join groups & vibes",
    body: "Communities meet every week. Live vibe rooms let you chat with people before you ever show up.",
    tint: "bg-green-soft text-green-ink",
  },
  {
    icon: <UserPlus size={30} />,
    title: "Find & follow your people",
    body: "Tap the search icon (top-right) to find people by name or interest, follow them, and their plans land in your Following feed.",
    tint: "bg-dusk-soft text-dusk",
  },
];

export function Tutorial() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);

  useEffect(() => {
    try { if (!localStorage.getItem(KEY)) setOpen(true); } catch { /* ignore */ }
  }, []);

  function done() {
    try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    setOpen(false);
  }
  const last = i === STEPS.length - 1;
  const step = STEPS[i];

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-center justify-center p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button aria-label="Skip" className="absolute inset-0 bg-ink/50" onClick={done} />
          <motion.div
            initial={{ scale: 0.92, y: 16, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="relative z-10 w-full max-w-[360px] rounded-3xl border border-line bg-paper p-6 shadow-[0_20px_60px_rgba(26,23,20,0.25)]"
          >
            <button onClick={done} aria-label="Skip tour" className="absolute right-4 top-4 grid size-8 place-items-center rounded-full bg-surface-2 text-ink-faint">
              <X size={15} />
            </button>

            <AnimatePresence mode="wait">
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="flex flex-col items-center text-center"
              >
                <div className={`grid size-20 place-items-center rounded-3xl ${step.tint}`}>{step.icon}</div>
                <h2 className="mt-5 font-display text-2xl font-extrabold text-ink">{step.title}</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{step.body}</p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-6 flex items-center justify-center gap-1.5">
              {STEPS.map((_, idx) => (
                <span key={idx} className={`h-1.5 rounded-full transition-all ${idx === i ? "w-5 bg-coral" : "w-1.5 bg-line-strong"}`} />
              ))}
            </div>

            <div className="mt-5 flex items-center gap-2">
              {!last && <button onClick={done} className="px-3 py-2.5 text-sm font-bold text-ink-faint">Skip</button>}
              <Button block onClick={() => (last ? done() : setI((v) => v + 1))}>
                {last ? "Start exploring" : <>Next <ArrowRight size={16} /></>}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
