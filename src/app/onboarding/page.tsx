"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Loader2, Check, ArrowRight, ArrowLeft } from "lucide-react";
import { DEFAULT_CATEGORIES } from "@/lib/config";

const cats = (DEFAULT_CATEGORIES as { id: string; label: string }[]) ?? [];
const GENDERS = [
  { key: "female", label: "Woman" },
  { key: "male", label: "Man" },
  { key: "nonbinary", label: "Nonbinary" },
];

const EASE = [0.16, 1, 0.3, 1] as const;
const STEPS = [
  { title: "Let us set you up.", line: "This shapes who and what you see, in both worlds." },
  { title: "What are you into?", line: "Pick up to 8. We use these to find plans and people for you." },
];

export default function Onboarding() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [age, setAge] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion();
  const slide = reduce ? 0 : 40;
  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };

  const toggle = (id: string) =>
    setInterests((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < 8 ? [...cur, id] : cur));

  const valid = name.trim() && interests.length > 0;

  async function finish() {
    if (!valid) return;
    setBusy(true);
    try {
      await fetch("/api/auth/onboard", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, gender: gender || "unspecified", age: age ? Number(age) : undefined, interests }),
      });
      router.replace("/");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative z-10 min-h-dvh overflow-x-hidden px-6 pb-32 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="flex h-9 items-center gap-3">
        <AnimatePresence initial={false}>
          {step > 0 && (
            <motion.button
              key="back"
              onClick={() => go(0)}
              aria-label="Back"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.12 } }}
              transition={{ duration: 0.25, ease: EASE }}
              className="press -ml-1 grid size-9 shrink-0 place-items-center rounded-full border border-line-strong text-ink-soft"
            >
              <ArrowLeft size={17} />
            </motion.button>
          )}
        </AnimatePresence>
        <div className="flex flex-1 items-center gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={2} aria-valuenow={step + 1} aria-label="Setup progress">
          {STEPS.map((_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-line-strong">
              <motion.span
                className="block h-full origin-left rounded-full bg-rose"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: i <= step ? 1 : 0 }}
                transition={{ duration: 0.45, delay: i === 0 && !reduce ? 0.15 : 0, ease: EASE }}
              />
            </span>
          ))}
        </div>
        <span className="tnum text-[12px] font-semibold text-ink-faint">{step + 1}/2</span>
      </div>

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.section
          key={step}
          custom={dir}
          variants={{
            enter: (d: number) => ({ opacity: 0, x: d * slide }),
            center: { opacity: 1, x: 0, transition: { duration: 0.34, ease: EASE } },
            exit: (d: number) => ({ opacity: 0, x: d * -slide, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          className="mt-8"
        >
          <motion.h1
            initial={{ opacity: 0, y: reduce ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="font-display text-[2.4rem] font-light leading-tight tracking-tight text-ink"
          >
            {STEPS[step].title}
          </motion.h1>
          <p className="mt-2 text-[15px] text-ink-soft">{STEPS[step].line}</p>

          {step === 0 ? (
            <div className="stagger mt-8 space-y-6">
              <div>
                <label htmlFor="name" className="mb-2 block text-[13px] font-semibold text-ink-faint">Your name</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && name.trim() && go(1)}
                  placeholder="What should people call you?" maxLength={60} autoComplete="given-name"
                  className="h-13 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3.5 text-[15px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-rose" />
              </div>

              <div>
                <span className="mb-2 block text-[13px] font-semibold text-ink-faint">You are</span>
                <div className="flex gap-2" role="radiogroup" aria-label="Gender">
                  {GENDERS.map((g) => (
                    <button key={g.key} role="radio" aria-checked={gender === g.key} onClick={() => setGender(g.key)}
                      className={`press flex-1 rounded-2xl border py-3 text-sm font-semibold transition-colors duration-200 ${gender === g.key ? "border-rose bg-rose text-white" : "border-line-strong text-ink-soft"}`}>
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="age" className="mb-2 block text-[13px] font-semibold text-ink-faint">Age <span className="font-semibold">(for dating)</span></label>
                <input id="age" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="24"
                  className="tnum h-13 w-28 rounded-2xl border border-line-strong bg-surface px-4 py-3.5 text-[15px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-rose" />
              </div>
            </div>
          ) : (
            <div className="mt-8">
              <p className="mb-3 text-[13px] font-semibold text-ink-faint">
                Picked <motion.span key={interests.length} initial={{ opacity: 0.4, y: reduce ? 0 : -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: EASE }} className="tnum inline-block text-rose">{interests.length}</motion.span> of 8
              </p>
              <div className="stagger flex flex-wrap gap-2">
                {cats.map((c) => {
                  const on = interests.includes(c.id);
                  return (
                    <button key={c.id} onClick={() => toggle(c.id)} aria-pressed={on}
                      className={`press flex items-center gap-1 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200 ${on ? "border-rose bg-rose-soft text-rose" : "border-line-strong text-ink-soft"}`}>
                      {on && <Check size={13} strokeWidth={3} className="pop-in -ml-0.5" />}
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </motion.section>
      </AnimatePresence>

      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-[440px] bg-gradient-to-t from-bg via-bg/95 to-transparent px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
        {step === 0 ? (
          <button onClick={() => go(1)} disabled={!name.trim()}
            className="press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-rose text-lg font-semibold text-white transition-opacity disabled:opacity-40" style={{ boxShadow: "var(--shadow-rose)" }}>
            Next <ArrowRight size={20} />
          </button>
        ) : (
          <button onClick={finish} disabled={!valid || busy}
            className="press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-rose text-lg font-semibold text-white transition-opacity disabled:opacity-40" style={{ boxShadow: "var(--shadow-rose)" }}>
            {busy ? <Loader2 className="animate-spin" size={20} /> : <><Check size={20} /> Enter Spot</>}
          </button>
        )}
      </div>
    </main>
  );
}
