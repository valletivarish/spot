"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { haptic } from "@/lib/haptics";

export type Filters = { seeking: "women" | "men" | "everyone"; ageRange: [number, number]; scope: "city" | "anywhere" };

const MIN = 18;
const MAX = 60;
const SHOW: { key: Filters["seeking"]; label: string }[] = [
  { key: "women", label: "Women" },
  { key: "men", label: "Men" },
  { key: "everyone", label: "Everyone" },
];

function Segment<T extends string>({ value, options, onChange, id }: { value: T; options: { key: T; label: string }[]; onChange: (v: T) => void; id: string }) {
  return (
    <div className="flex rounded-full bg-white/[0.06] p-1" role="radiogroup">
      {options.map((o) => (
        <button
          key={o.key}
          role="radio"
          aria-checked={value === o.key}
          onClick={() => {
            if (value !== o.key) haptic("tick");
            onChange(o.key);
          }}
          className={`press relative flex-1 rounded-full py-2.5 text-[14px] font-semibold transition-colors ${value === o.key ? "text-white" : "text-ink-faint"}`}
        >
          {value === o.key && <motion.span layoutId={id} className="absolute inset-0 -z-10 rounded-full bg-rose" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function DatingFilters({ initial, city, onClose, onApply }: { initial: Filters; city: string; onClose: () => void; onApply: (f: Filters) => void }) {
  const [f, setF] = useState(initial);
  const [lo, hi] = f.ageRange;
  const pct = (v: number) => ((v - MIN) / (MAX - MIN)) * 100;
  const setAge = (which: 0 | 1, v: number) => {
    const next: [number, number] = which === 0 ? [Math.min(v, hi - 1), hi] : [lo, Math.max(v, lo + 1)];
    if (next[0] !== lo || next[1] !== hi) haptic("tick");
    setF({ ...f, ageRange: next });
  };

  return (
    <>
      <motion.div className="fixed inset-0 z-50 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        role="dialog"
        aria-label="Filters"
        className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[440px] rounded-t-[30px] border-t border-white/10 bg-bg-2 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%", transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } }}
        transition={{ type: "spring", stiffness: 380, damping: 36 }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_e, i) => (i.offset.y > 90 || i.velocity.y > 500) && onClose()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />
        <h2 className="font-display text-[24px] text-ink">Filters</h2>

        <p className="mb-2 mt-5 text-[13px] font-semibold text-ink-soft">Show me</p>
        <Segment id="f-show" value={f.seeking} options={SHOW} onChange={(seeking) => setF({ ...f, seeking })} />

        <div className="mb-3 mt-6 flex items-baseline justify-between">
          <p className="text-[13px] font-semibold text-ink-soft">Age</p>
          <p className="tnum text-[15px] font-semibold text-ink">
            {lo} to {hi === MAX ? `${MAX}+` : hi}
          </p>
        </div>
        <div className="relative h-8">
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/10" />
          <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-rose" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
          {([0, 1] as const).map((w) => (
            <input
              key={w}
              type="range"
              min={MIN}
              max={MAX}
              value={f.ageRange[w]}
              onChange={(e) => setAge(w, Number(e.target.value))}
              aria-label={w ? "Oldest" : "Youngest"}
              className="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent"
            />
          ))}
        </div>

        <p className="mb-2 mt-6 text-[13px] font-semibold text-ink-soft">Where</p>
        <Segment
          id="f-where"
          value={f.scope}
          options={[
            { key: "anywhere", label: "Any city" },
            { key: "city", label: city ? `Only ${city}` : "My city" },
          ]}
          onChange={(scope) => setF({ ...f, scope })}
        />
        <p className="mt-2 text-[12.5px] text-ink-faint">
          {f.scope === "anywhere" ? `People in ${city || "your city"} come first, then other cities.` : `Only people in ${city || "your city"}.`}
        </p>

        <button
          onClick={() => {
            haptic("success");
            onApply(f);
          }}
          className="press mt-6 h-13 w-full rounded-full bg-gradient-to-r from-[#ff6a8b] to-rose-deep py-3.5 text-[15px] font-semibold text-white"
          style={{ boxShadow: "var(--shadow-rose)" }}
        >
          Show people
        </button>
      </motion.div>
    </>
  );
}
