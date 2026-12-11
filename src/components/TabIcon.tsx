"use client";
import { motion, useReducedMotion, type TargetAndTransition } from "framer-motion";
import type { LucideIcon } from "lucide-react";

// Each tab moves in its own way the moment it becomes active, so arriving feels like
// the place answered. It plays once per activation and rests otherwise.
export type TabMotion = "hop" | "wiggle" | "spin" | "drop" | "beat" | "flicker" | "nod";

const PLAY: Record<TabMotion, TargetAndTransition> = {
  hop: { y: [0, -7, 0, -2, 0], scaleY: [1, 1.08, 0.92, 1.02, 1], transition: { duration: 0.55, ease: "easeOut" } },
  wiggle: { rotate: [0, -14, 10, -5, 0], transition: { duration: 0.5, ease: "easeOut" } },
  spin: { rotate: [0, -30, 360], transition: { duration: 0.7, times: [0, 0.2, 1], ease: [0.16, 1, 0.3, 1] } },
  drop: { y: [-9, 2, -1, 0], opacity: [0.4, 1, 1, 1], transition: { duration: 0.45, ease: "easeOut" } },
  beat: { scale: [1, 1.32, 0.94, 1.14, 1], transition: { duration: 0.6, ease: "easeOut" } },
  flicker: { scale: [1, 1.22, 0.96, 1.08, 1], rotate: [0, -8, 6, -2, 0], y: [0, -3, 0, -1, 0], transition: { duration: 0.6, ease: "easeOut" } },
  nod: { y: [0, -4, 1, 0], rotate: [0, -10, 4, 0], transition: { duration: 0.5, ease: "easeOut" } },
};

export function TabIcon({
  Icon,
  active,
  play,
  strokeWidth,
  fill = "none",
}: {
  Icon: LucideIcon;
  active: boolean;
  play: TabMotion;
  strokeWidth: number;
  fill?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.span key={active ? "on" : "off"} className="grid place-items-center" animate={active && !reduce ? PLAY[play] : undefined}>
      <Icon size={20} strokeWidth={strokeWidth} fill={fill} />
    </motion.span>
  );
}
