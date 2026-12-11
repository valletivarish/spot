"use client";
import { motion } from "framer-motion";
import { Heart, Star, X } from "lucide-react";

export type ReactionKind = "like" | "pass" | "super";

// Fixed offsets so server and client agree and every play looks the same.
const FLOAT = [-70, -34, 4, 38, 72, -52, 56];
const SPRAY = Array.from({ length: 12 }, (_, k) => (k / 12) * Math.PI * 2 + 0.2);

/** One-shot reaction over the deck: plays once per key, then sits invisible. */
export function Reaction({ kind }: { kind: ReactionKind }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center overflow-visible" aria-hidden>
      {kind === "like" && <Like />}
      {kind === "super" && <Super />}
      {kind === "pass" && <Nope />}
    </div>
  );
}

function Like() {
  return (
    <>
      <motion.div
        className="text-rose drop-shadow-[0_10px_30px_rgba(255,71,111,0.6)]"
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [0.3, 1.25, 1, 1.15], opacity: [0, 1, 1, 0], y: [0, 0, 0, -30] }}
        transition={{ duration: 0.6, times: [0, 0.3, 0.6, 1], ease: "easeOut" }}
      >
        <Heart size={120} fill="currentColor" strokeWidth={0} />
      </motion.div>
      {FLOAT.map((dx, k) => (
        <motion.div
          key={k}
          className="absolute text-rose"
          style={{ left: `calc(50% + ${dx}px)`, top: "55%" }}
          initial={{ opacity: 0, y: 0, scale: 0.4 }}
          animate={{ opacity: [0, 1, 0], y: -200 - (k % 3) * 40, x: [0, dx * 0.15, -dx * 0.1], scale: 0.6 + (k % 3) * 0.25, rotate: dx / 4 }}
          transition={{ duration: 0.8, delay: 0.1 + k * 0.035, ease: [0.2, 0.7, 0.3, 1] }}
        >
          <Heart size={22} fill="currentColor" strokeWidth={0} />
        </motion.div>
      ))}
    </>
  );
}

function Super() {
  return (
    <>
      {[0, 0.12].map((d) => (
        <motion.div
          key={d}
          className="absolute size-40 rounded-full border-[3px] border-ember"
          initial={{ scale: 0.4, opacity: 0.9 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: 0.8, delay: 0.1 + d, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
      <motion.div
        className="text-ember drop-shadow-[0_10px_34px_rgba(255,178,122,0.7)]"
        initial={{ scale: 0.2, rotate: -90, opacity: 0 }}
        animate={{ scale: [0.2, 1.35, 1, 1.2], rotate: [-90, 10, 0, 0], opacity: [0, 1, 1, 0], y: [0, 0, 0, -50] }}
        transition={{ duration: 0.7, times: [0, 0.3, 0.62, 1], ease: "easeOut" }}
      >
        <Star size={124} fill="currentColor" strokeWidth={0} />
      </motion.div>
      {SPRAY.map((a, k) => {
        const r = 130 + (k % 3) * 35;
        const Icon = k % 2 ? Heart : Star;
        return (
          <motion.div
            key={k}
            className={`absolute ${k % 2 ? "text-rose" : "text-ember"}`}
            initial={{ x: 0, y: 0, opacity: 0, scale: 0.3 }}
            animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r - 30, opacity: [0, 1, 0], scale: [0.3, 1, 0.6], rotate: k * 30 }}
            transition={{ duration: 0.75, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          >
            <Icon size={18 + (k % 3) * 5} fill="currentColor" strokeWidth={0} />
          </motion.div>
        );
      })}
    </>
  );
}

function Nope() {
  return (
    <motion.div
      className="text-white/90 drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
      initial={{ scale: 0.3, opacity: 0 }}
      animate={{ scale: [0.3, 1.15, 1, 1, 0.8], opacity: [0, 1, 1, 1, 0], rotate: [0, 0, -12, 10, 40], y: [0, 0, 0, 0, 120] }}
      transition={{ duration: 0.6, times: [0, 0.25, 0.42, 0.58, 1], ease: "easeOut" }}
    >
      <X size={110} strokeWidth={3} />
    </motion.div>
  );
}
