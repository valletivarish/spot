"use client";

import { FIELDS, MAX_FIELDS, WORK_KINDS, type Field, type WorkKind } from "@/lib/work";
import { haptic } from "@/lib/haptics";

export const chipClass = (on: boolean) => `press rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200 disabled:opacity-40 ${on ? "border-ink bg-ink text-bg" : "border-line-strong text-ink-soft"}`;

/** What you do, and your fields. Both optional; they decide which "only for…" posts you see. */
export function WorkFields({ kind, fields, onChange }: { kind: WorkKind | ""; fields: Field[]; onChange: (v: { kind: WorkKind | ""; fields: Field[] }) => void }) {
  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="What you do" className="flex flex-wrap gap-2">
        {WORK_KINDS.map((k) => (
          <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} onClick={() => { haptic("tick"); onChange({ kind: kind === k.id ? "" : k.id, fields }); }} className={chipClass(kind === k.id)}>{k.label}</button>
        ))}
      </div>
      <div>
        <p className="mb-2 text-[12.5px] text-ink-soft">Your field, or what you&apos;re curious about. Up to {MAX_FIELDS}</p>
        <div className="flex flex-wrap gap-2">
          {FIELDS.map((f) => {
            const on = fields.includes(f.id);
            return <button key={f.id} type="button" aria-pressed={on} disabled={!on && fields.length >= MAX_FIELDS} onClick={() => { haptic("tick"); onChange({ kind, fields: on ? fields.filter((x) => x !== f.id) : [...fields, f.id] }); }} className={chipClass(on)}>{f.label}</button>;
          })}
        </div>
      </div>
    </div>
  );
}
