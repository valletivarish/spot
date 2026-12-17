"use client";

import { useRouter } from "next/navigation";
import { Heart, Users } from "lucide-react";
import { switchWorld } from "@/lib/worldSwitch";

/**
 * Friends | Dating, in the same place at the top of both sides of the app,
 * so you always see which one you're in and switch with one tap.
 */
export function WorldToggle({ world }: { world: "meet" | "dating" }) {
  const router = useRouter();
  const day = world === "meet";

  const side = (key: "meet" | "dating") => {
    const on = key === world;
    const label = key === "meet" ? "Friends" : "Dating";
    const Icon = key === "meet" ? Users : Heart;
    return (
      <button
        key={key}
        role="tab"
        aria-selected={on}
        onClick={(e) => !on && switchWorld(key, e.currentTarget, router)}
        className={`press flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors ${
          on
            ? key === "meet"
              ? "bg-mint text-white"
              : "bg-gradient-to-b from-rose to-rose-deep text-white"
            : day
              ? "text-ink-soft"
              : "text-white/60"
        }`}
        style={on ? { boxShadow: key === "meet" ? "var(--shadow-mint)" : "var(--shadow-rose)" } : undefined}
      >
        <Icon size={14} strokeWidth={2.4} fill={on && key === "dating" ? "currentColor" : "none"} />
        {label}
      </button>
    );
  };

  return (
    <div
      role="tablist"
      aria-label="Friends or Dating"
      className={`flex items-center gap-0.5 rounded-full p-1 ${day ? "bg-surface" : "border border-white/10 bg-white/[0.07]"}`}
      style={day ? { boxShadow: "var(--shadow-card)" } : undefined}
    >
      {side("meet")}
      {side("dating")}
    </div>
  );
}
