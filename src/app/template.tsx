"use client";

import { motion, useReducedMotion } from "framer-motion";

// Re-mounts on every navigation: a short fade-in for each screen.
// Opacity only: a transform here would become the containing block for every
// `position: fixed` element on the page (overlays, the RSVP pill) and make them jump.
// The rise comes from each page's own `.stagger` / `.rise` entrances.
// `initial` must match the server render, so reduced motion only changes the transition.
export default function Template({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="flex min-h-dvh flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduce ? { duration: 0 } : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
