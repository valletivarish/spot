"use client";

import { useRef } from "react";
import { Globe, Lock } from "lucide-react";
import { ageOn, dobProblem, parseDob, type Privacy } from "@/lib/dob";
import { haptic } from "@/lib/haptics";

export type DobDraft = { d: string; m: string; y: string };
export const EMPTY_DOB: DobDraft = { d: "", m: "", y: "" };
export const toDob = (x: DobDraft) => `${x.y}-${x.m.padStart(2, "0")}-${x.d.padStart(2, "0")}`;

const box = "tnum h-13 rounded-2xl border border-line-strong bg-surface text-center text-[17px] font-semibold text-ink outline-none transition-colors placeholder:font-normal placeholder:text-ink-faint focus:border-ink";

/** Day, month, year. Three small boxes are quicker on a phone than scrolling a calendar back 25 years. */
export function DobFields({ value, onChange }: { value: DobDraft; onChange: (v: DobDraft) => void }) {
  const month = useRef<HTMLInputElement>(null);
  const year = useRef<HTMLInputElement>(null);
  const set = (k: keyof DobDraft, raw: string, max: number, next?: React.RefObject<HTMLInputElement | null>) => {
    const v = raw.replace(/\D/g, "").slice(0, max);
    onChange({ ...value, [k]: v });
    if (v.length === max) next?.current?.focus();
  };
  const full = value.y.length === 4 && value.d && value.m;
  const dob = toDob(value);
  const problem = full ? dobProblem(dob) : null;
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-semibold text-ink-soft">Date of birth</legend>
      <div className="flex gap-2">
        <input aria-label="Day" inputMode="numeric" autoComplete="bday-day" placeholder="DD" value={value.d} onChange={(e) => set("d", e.target.value, 2, month)} className={`${box} w-16`} />
        <input ref={month} aria-label="Month" inputMode="numeric" autoComplete="bday-month" placeholder="MM" value={value.m} onChange={(e) => set("m", e.target.value, 2, year)} className={`${box} w-16`} />
        <input ref={year} aria-label="Year" inputMode="numeric" autoComplete="bday-year" placeholder="YYYY" value={value.y} onChange={(e) => set("y", e.target.value, 4)} className={`${box} w-24`} />
      </div>
      <p aria-live="polite" className={`mt-2 text-[12.5px] ${problem ? "font-semibold text-rose" : "text-ink-soft"}`}>
        {problem ?? (full && parseDob(dob) ? `You're ${ageOn(dob)}. This can't be changed later, so check it.` : "You need to be 18 or over. This can't be changed later.")}
      </p>
    </fieldset>
  );
}

const CHOICES: { id: Privacy; Icon: typeof Lock; title: string; line: string }[] = [
  { id: "public", Icon: Globe, title: "Public account", line: "Anyone can follow you, and see posts you share with everyone" },
  { id: "private", Icon: Lock, title: "Private account", line: "You approve who follows you. Only they and your friends see your posts" },
];

export function PrivacyChoice({ value, onChange }: { value: Privacy | ""; onChange: (p: Privacy) => void }) {
  return (
    <div role="radiogroup" aria-label="Your account" className="space-y-2">
      {CHOICES.map(({ id, Icon, title, line }) => (
        <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => { haptic("tick"); onChange(id); }}
          className={`press flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${value === id ? "border-ink bg-surface-2" : "border-line-strong bg-surface"}`}>
          <Icon size={18} className="mt-0.5 shrink-0 text-ink" />
          <span>
            <span className="block text-[14.5px] font-semibold text-ink">{title}</span>
            <span className="block text-[12.5px] leading-snug text-ink-soft">{line}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
