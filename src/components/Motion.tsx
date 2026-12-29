"use client";

import { MotionConfig } from "framer-motion";

/** People who ask their device for less motion get fades instead of slides, everywhere. */
export function Motion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
