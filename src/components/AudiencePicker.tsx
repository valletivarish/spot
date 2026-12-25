"use client";

import { useState } from "react";
import { ChevronDown, Eye } from "lucide-react";
import { PRESETS, WHO, audienceLabel, samePick, type Audience } from "@/lib/audienceText";
import { FIELDS, WORK_KINDS } from "@/lib/work";
import { haptic } from "@/lib/haptics";
import { chipClass } from "./WorkFields";

/** "Who can see this": one line until it's opened. */
export function AudiencePicker({ value, onChange, isPrivate = false }: { value: Audience; onChange: (a: Audience) => void; isPrivate?: boolean }) {
  const [open, setOpen] = useState(false);
  const set = (x: Partial<Audience>) => {
    haptic("tick");
    onChange({ ...value, ...x });
  };
  const flip = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
  const some = value.kinds.length > 0 || value.fields.length > 0;
  return (
    <section className="rounded-3xl bg-surface-2">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <Eye size={18} className="shrink-0 text-ink-soft" />
        <span className="min-w-0 flex-1">
          <span className="block text-[12.5px] text-ink-soft">Who can see this</span>
          <span className="block truncate text-[14.5px] font-semibold text-ink">{audienceLabel(value) ?? "Everyone nearby"}</span>
        </span>
        <ChevronDown size={18} className={`shrink-0 text-ink-soft transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="space-y-4 px-4 pb-4">
          <div role="radiogroup" aria-label="Who can see this" className="space-y-1.5">
            {WHO.filter((w) => !isPrivate || w.id !== "everyone").map((w) => (
              <button key={w.id} type="button" role="radio" aria-checked={value.who === w.id} onClick={() => set({ who: w.id })} className={`press block w-full rounded-2xl border px-4 py-2.5 text-left ${value.who === w.id ? "border-ink bg-surface" : "border-line-strong"}`}>
                <span className="block text-[14px] font-semibold text-ink">{w.label}</span>
                <span className="block text-[12.5px] text-ink-soft">{w.line}</span>
              </button>
            ))}
            {isPrivate && <p className="px-1 text-[12.5px] text-ink-soft">Your account is private, so posts stay with friends and followers.</p>}
          </div>
          <div>
            <p className="mb-2 text-[13px] font-semibold text-ink">Only show it to some of them</p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => {
                const on = samePick(p, value);
                return <button key={p.label} type="button" aria-pressed={on} onClick={() => set(on ? { kinds: [], fields: [] } : { kinds: p.kinds, fields: p.fields })} className={chipClass(on)}>{p.label}</button>;
              })}
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-[13px] font-semibold text-ink-soft">Choose your own</summary>
              <div className="mt-2 flex flex-wrap gap-2" aria-label="What they do">
                {WORK_KINDS.map((k) => <button key={k.id} type="button" aria-pressed={value.kinds.includes(k.id)} onClick={() => set({ kinds: flip(value.kinds, k.id) })} className={chipClass(value.kinds.includes(k.id))}>{k.many}</button>)}
              </div>
              <div className="mt-2 flex flex-wrap gap-2" aria-label="Their field">
                {FIELDS.map((f) => <button key={f.id} type="button" aria-pressed={value.fields.includes(f.id)} onClick={() => set({ fields: flip(value.fields, f.id) })} className={chipClass(value.fields.includes(f.id))}>{f.label}</button>)}
              </div>
            </details>
            {some && <p className="mt-2.5 text-[12.5px] leading-snug text-ink-soft">People say what they do themselves, and we don&apos;t check. Good for finding the right crowd, not for keeping a secret.</p>}
          </div>
        </div>
      )}
    </section>
  );
}
