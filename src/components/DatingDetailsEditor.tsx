"use client";

import { haptic } from "@/lib/haptics";
import { HABITS, HABIT_KEYS, INTENTS, LANGUAGES, PROFESSIONS, feetInches, type DatingDetails, type HabitKey } from "@/lib/datingProfile";

function Pick({ options, value, onPick }: { options: { id: string; label: string }[]; value?: string; onPick: (v: string | undefined) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => {
              haptic("tick");
              onPick(on ? undefined : o.id); // tap again to clear
            }}
            className={`press rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${on ? "border-rose bg-rose text-white" : "border-white/12 bg-white/[0.04] text-ink-soft"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => <p className="mb-2 mt-5 text-[13px] font-semibold text-ink-soft first:mt-0">{children}</p>;

/** Profession, what you're looking for, habits, languages and height. Every part is optional. */
export function DatingDetailsEditor({ value, onChange, only }: { value: DatingDetails; onChange: (d: DatingDetails) => void; only?: "work" | "life" }) {
  const set = (patch: Partial<DatingDetails>) => onChange({ ...value, ...patch });
  const setHabit = (k: HabitKey, v?: string) => {
    const habits = { ...(value.habits ?? {}) };
    if (v) habits[k] = v;
    else delete habits[k];
    set({ habits });
  };
  const langs = new Set(value.languages ?? []);

  return (
    <div>
      {only !== "life" && (
        <>
          <Label>What you&apos;re looking for</Label>
          <div className="grid gap-2">
            {INTENTS.map((i) => {
              const on = value.intent === i.id;
              return (
                <button
                  key={i.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    haptic("tick");
                    set({ intent: on ? undefined : i.id });
                  }}
                  className={`press rounded-2xl border px-4 py-3 text-left transition-colors ${on ? "border-rose bg-rose/15" : "border-white/10 bg-white/[0.04]"}`}
                >
                  <span className={`block text-[15px] font-semibold ${on ? "text-rose" : "text-ink"}`}>{i.label}</span>
                  <span className="block text-[12.5px] text-ink-faint">{i.line}</span>
                </button>
              );
            })}
          </div>

          <Label>Work</Label>
          <Pick options={PROFESSIONS.map((p) => ({ id: p.id, label: p.label }))} value={value.profession} onPick={(profession) => set({ profession })} />
          <input
            aria-label="Your role"
            value={value.jobTitle ?? ""}
            onChange={(e) => set({ jobTitle: e.target.value.slice(0, 60) || undefined })}
            placeholder="Your role, in your words (optional)"
            className="mt-3 h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-rose/60"
          />
        </>
      )}

      {only !== "work" && (
        <>
          {HABIT_KEYS.map((k) => (
            <div key={k}>
              <Label>{HABITS[k].label}</Label>
              <Pick options={HABITS[k].options.map((o) => ({ id: o, label: o }))} value={value.habits?.[k]} onPick={(v) => setHabit(k, v)} />
            </div>
          ))}

          <Label>Languages you speak</Label>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => {
              const on = langs.has(l);
              return (
                <button
                  key={l}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    haptic("tick");
                    const next = new Set(langs);
                    if (on) next.delete(l);
                    else next.add(l);
                    set({ languages: next.size ? [...next] : undefined });
                  }}
                  className={`press rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${on ? "border-rose bg-rose text-white" : "border-white/12 bg-white/[0.04] text-ink-soft"}`}
                >
                  {l}
                </button>
              );
            })}
          </div>

          <Label>Height {value.heightCm ? <span className="tnum text-ink">· {feetInches(value.heightCm)} ({value.heightCm} cm)</span> : <span className="text-ink-faint">· optional</span>}</Label>
          <input
            type="range"
            min={140}
            max={205}
            value={value.heightCm ?? 165}
            onChange={(e) => set({ heightCm: Number(e.target.value) })}
            aria-label="Height in centimetres"
            className="h-7 w-full accent-[var(--rose)]"
          />
        </>
      )}
    </div>
  );
}
