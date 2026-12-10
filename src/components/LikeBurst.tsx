"use client";

import { motion } from "framer-motion";

// A one-shot particle "blast" played over a like button the moment it's tapped.
// Mounts only while active (parent keys it / conditionally renders), so each tap
// replays the animation from scratch. Nothing starts from scale(0); it fades in from a
// visible size instead. Pure transform/opacity, so it stays on the compositor.
const N = 9;

export function LikeBurst({ color = "var(--rose)" }: { color?: string }) {
  return (
    <span className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
      {/* expanding ring */}
      <motion.span
        initial={{ scale: 0.6, opacity: 0.8 }}
        animate={{ scale: 2.6, opacity: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="absolute left-1/2 top-1/2 size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
        style={{ borderColor: color }}
      />
      {/* radial particles */}
      {Array.from({ length: N }).map((_, i) => {
        const ang = (i / N) * Math.PI * 2;
        const dist = 16 + (i % 3) * 7;
        return (
          <motion.span
            key={i}
            initial={{ x: 0, y: 0, scale: 0.5, opacity: 0 }}
            animate={{ x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, scale: [0.5, 1, 0.3], opacity: [0, 1, 0] }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="absolute size-1.5 rounded-full"
            style={{ background: color }}
          />
        );
      })}
    </span>
  );
}
