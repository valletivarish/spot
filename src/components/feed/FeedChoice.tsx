"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { FIELDS, type Field } from "@/lib/work";
import { haptic } from "@/lib/haptics";
import { chipClass } from "@/components/WorkFields";

export type FeedPref = { from: "everyone" | "following" | "friends"; fields: Field[] };
// Friends and the people you follow are one tab: side by side they showed nearly the same posts. "Friends only" is in the filters.
const FROM = [["everyone", "Nearby"], ["following", "Your people"]] as const;

/** What your Home feed shows. Saved to your account, so it's the same next time. */
export function FeedChoice({ value, onChange }: { value: FeedPref; onChange: (p: FeedPref) => void }) {
  const [open, setOpen] = useState(false);
  const mine = value.from !== "everyone";
  const friendsOnly = value.from === "friends";
  const pick = (p: Partial<FeedPref>) => {
    haptic("tick");
    onChange({ ...value, ...p });
  };
  return (
    <section aria-label="What your feed shows" className="px-4">
      <div className="flex items-center gap-2">
        <div role="radiogroup" aria-label="Posts from" className="flex flex-1 rounded-full bg-surface-2 p-1">
          {FROM.map(([id, label]) => (
            <button key={id} role="radio" aria-checked={mine === (id !== "everyone")} onClick={() => mine !== (id !== "everyone") && pick({ from: id })} className={`press flex-1 rounded-full py-2 text-[13.5px] font-semibold transition-colors ${mine === (id !== "everyone") ? "bg-surface text-ink shadow-sm" : "text-ink-soft"}`}>{label}</button>
          ))}
        </div>
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Filter your feed" className={`press relative grid size-11 shrink-0 place-items-center rounded-full ${value.fields.length || friendsOnly ? "bg-ink text-bg" : "bg-surface-2 text-ink-soft"}`}>
          <SlidersHorizontal size={17} />
        </button>
      </div>
      {open && (
        <div className="rise mt-3">
          {mine && (
            <button role="switch" aria-checked={friendsOnly} onClick={() => pick({ from: friendsOnly ? "following" : "friends" })} className="press mb-4 flex w-full items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-left">
              <span className="flex-1"><span className="block text-[14px] font-semibold text-ink">Friends only</span><span className="block text-[13px] leading-snug text-ink-soft">Leave out people you just follow</span></span>
              <span className={`flex h-[28px] w-[46px] shrink-0 rounded-full p-[2px] transition-colors ${friendsOnly ? "justify-end bg-mint" : "justify-start bg-line-strong"}`}><span className="size-6 rounded-full bg-white" /></span>
            </button>
          )}
          <p className="mb-2 text-[13px] text-ink-soft">Only posts by people in</p>
          <div className="flex flex-wrap gap-2">
            {FIELDS.map((f) => {
              const on = value.fields.includes(f.id);
              return <button key={f.id} aria-pressed={on} onClick={() => pick({ fields: on ? value.fields.filter((x) => x !== f.id) : [...value.fields, f.id] })} className={chipClass(on)}>{f.label}</button>;
            })}
            {value.fields.length > 0 && <button onClick={() => pick({ fields: [] })} className="press px-2 text-[13px] font-semibold text-mint-deep">Clear</button>}
          </div>
        </div>
      )}
    </section>
  );
}
