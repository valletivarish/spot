"use client";

import { useEffect, useState } from "react";
import { haptic } from "@/lib/haptics";
import { useRouter } from "next/navigation";
import { takeNext } from "@/lib/nextPath";
import { PhotoEdit } from "@/components/PhotoEdit";
import { DobFields, EMPTY_DOB, PrivacyChoice, toDob, type DobDraft } from "@/components/DobFields";
import { WorkFields } from "@/components/WorkFields";
import { dobProblem, type Privacy } from "@/lib/dob";
import type { Field, WorkKind } from "@/lib/work";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Loader2, Check, ArrowRight, ArrowLeft } from "lucide-react";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { LocateError, locateMe, type LocateCode, type Located } from "@/lib/locate";
import { LogoPulse } from "@/components/Logo";
import { LocationNeeded } from "@/components/LocationNeeded";
import { TENURES, type Tenure } from "@/lib/newcomer";

const cats = (DEFAULT_CATEGORIES as { id: string; label: string }[]) ?? [];
const GENDERS = [
  { key: "female", label: "Woman" },
  { key: "male", label: "Man" },
  { key: "nonbinary", label: "Nonbinary" },
];

const EASE = [0.16, 1, 0.3, 1] as const;
const DRAFT = "spot:onboarding";
const STEPS = [
  { title: "About you", line: "So people know who they're meeting." },
  { title: "What are you into?", line: "Pick up to 8. We use these to find plans and people for you." },
  { title: "Where are you?", line: "Any city, town or village in India. Everything on Spot starts from here." },
];

export default function Onboarding() {
  const router = useRouter();
  // a refresh keeps what you typed (this tab only)
  const draft = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(DRAFT) ?? "{}") as Partial<{ name: string; gender: string; dob: DobDraft; privacy: Privacy; interests: string[] }>;
    } catch {
      return {};
    }
  })[0];
  const [name, setName] = useState(draft.name ?? "");
  const [gender, setGender] = useState(draft.gender ?? "");
  const [dob, setDob] = useState<DobDraft>(draft.dob ?? EMPTY_DOB);
  const [privacy, setPrivacy] = useState<Privacy | "">(draft.privacy ?? "");
  const [work, setWork] = useState<{ kind: WorkKind | ""; fields: Field[] }>({ kind: "", fields: [] });
  const [interests, setInterests] = useState<string[]>(draft.interests ?? []);
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [at, setAt] = useState<Located | null>(null); // where you are, from your location; there's no other way to set it
  const [locCode, setLocCode] = useState<LocateCode | null>(null);
  const [finding, setFinding] = useState(false);
  const [tenure, setTenure] = useState<Tenure | "">("");
  const reduce = useReducedMotion();
  const slide = reduce ? 0 : 40;
  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };

  async function find() {
    setFinding(true);
    setLocCode(null);
    try {
      setAt(await locateMe());
      haptic("success");
    } catch (e) {
      setLocCode(e instanceof LocateError ? e.code : "lost");
    } finally {
      setFinding(false);
    }
  }

  const toggle = (id: string) =>
    setInterests((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < 8 ? [...cur, id] : cur));

  useEffect(() => {
    fetch("/api/me/photos").then((r) => r.json()).then((d) => setPhoto(d.profile ?? "")).catch(() => {});
  }, []);

  useEffect(() => {
    sessionStorage.setItem(DRAFT, JSON.stringify({ name, gender, dob, privacy, interests }));
  }, [name, gender, dob, privacy, interests]);

  const step0Ok = name.trim() && privacy && !dobProblem(toDob(dob));
  const valid = step0Ok && interests.length > 0;

  async function finish() {
    if (!valid) return;
    setBusy(true);
    try {
      const r = await fetch("/api/auth/onboard", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, gender: gender || "unspecified", dob: toDob(dob), privacy, workKind: work.kind || undefined, fields: work.fields, interests, cityTenure: tenure || undefined }),
      }).catch(() => null);
      if (!r?.ok) {
        haptic("warning");
        const why = (await r?.json().catch(() => null))?.error;
        setError(r?.status === 401 ? "Your sign-in ran out. Sign in again" : r ? (why ?? "Couldn't save that. Check your details") : "No connection. Try again");
        return;
      }
      sessionStorage.removeItem(DRAFT);
      router.replace(takeNext("/meet"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="theme-day relative z-10 min-h-dvh overflow-x-hidden bg-bg text-ink px-6 pb-32 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <div className="flex h-9 items-center gap-3">
        <AnimatePresence initial={false}>
          {step > 0 && (
            <motion.button
              key="back"
              onClick={() => go(step - 1)}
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
        <div className="flex flex-1 items-center gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label="Setup progress">
          {STEPS.map((_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-line-strong">
              <motion.span
                className="block h-full origin-left rounded-full bg-mint"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: i <= step ? 1 : 0 }}
                transition={{ duration: 0.45, delay: i === 0 && !reduce ? 0.15 : 0, ease: EASE }}
              />
            </span>
          ))}
        </div>
        <span className="tnum text-[12px] font-semibold text-ink-faint">{step + 1}/{STEPS.length}</span>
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
              <div className="flex items-center gap-4">
                <PhotoEdit photo={photo} name={name} onChange={(p) => setPhoto(p.profile ?? "")} />
                <p className="text-[13.5px] leading-snug text-ink-soft">
                  <span className="block text-[15px] font-semibold text-ink">{photo ? "Looking good" : "Add a photo of you"}</span>
                  {photo ? "Tap it to change it." : "So people recognise you when you meet. You can add it later too."}
                </p>
              </div>
              <div>
                <label htmlFor="name" className="mb-2 block text-[13px] font-semibold text-ink-faint">Your name</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && step0Ok && go(1)}
                  placeholder="What should people call you?" maxLength={60} autoComplete="given-name"
                  className="h-13 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3.5 text-[16px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-mint" />
              </div>

              <div>
                <span className="mb-2 block text-[13px] font-semibold text-ink-faint">You are</span>
                <div className="flex gap-2" role="radiogroup" aria-label="Gender">
                  {GENDERS.map((g) => (
                    <button key={g.key} role="radio" aria-checked={gender === g.key} onClick={() => setGender(g.key)}
                      className={`press flex-1 rounded-2xl border py-3 text-sm font-semibold transition-colors duration-200 ${gender === g.key ? "border-mint bg-mint text-white" : "border-line-strong text-ink-soft"}`}>
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <DobFields value={dob} onChange={setDob} />

              <div>
                <p className="mb-2 text-[13px] font-semibold text-ink-faint">Your account</p>
                <PrivacyChoice value={privacy} onChange={setPrivacy} />
              </div>
            </div>
          ) : step === 2 ? (
            <div className="mt-8 space-y-6">
              {at ? (
                <div role="status" className="pop-in overflow-hidden rounded-[28px] bg-mint-soft px-5 py-7 text-center">
                  <LogoPulse className="mx-auto size-14" />
                  <p className="mt-7 text-[14px] text-ink-soft">You&apos;re in</p>
                  <p className="font-display text-[38px] font-semibold leading-tight text-ink">{at.city}</p>
                  <p className="mt-0.5 text-[14.5px] text-ink-soft">{[at.neighborhood !== at.city && at.neighborhood, at.state !== at.city && at.state].filter(Boolean).join(", ")}</p>
                  <button onClick={find} disabled={finding} className="press mt-3 h-10 px-4 text-[13.5px] font-semibold text-mint-deep">{finding ? "Checking" : "Check again"}</button>
                </div>
              ) : (
                <div className="text-center">
                  <LogoPulse className="mx-auto mb-12 mt-6 size-16" still={!!locCode && !finding} />
                  <LocationNeeded code={locCode} busy={finding} onTry={find} />
                </div>
              )}

              {at && (
                <div>
                  <p className="mb-3 text-[13px] font-semibold text-ink-faint">How long have you been in {at.city}?</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="How long you've been in the city">
                    {TENURES.map((t) => (
                      <button key={t.id} role="radio" aria-checked={tenure === t.id} onClick={() => { haptic("tick"); setTenure(tenure === t.id ? "" : t.id); }}
                        className={`press rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200 ${tenure === t.id ? "border-mint bg-mint-soft text-mint-deep" : "border-line-strong text-ink-soft"}`}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  {(tenure === "new" || tenure === "year") && (
                    <p className="mt-2 text-[12.5px] text-ink-soft">Welcome! We&apos;ll help you find your people in your first weeks.</p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-8">
              <p className="mb-3 text-[13px] font-semibold text-ink-faint">
                Picked <motion.span key={interests.length} initial={{ opacity: 0.4, y: reduce ? 0 : -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: EASE }} className="tnum inline-block text-mint-deep">{interests.length}</motion.span> of 8
              </p>
              <div className="stagger flex flex-wrap gap-2">
                {cats.map((c) => {
                  const on = interests.includes(c.id);
                  return (
                    <button key={c.id} onClick={() => toggle(c.id)} aria-pressed={on}
                      className={`press flex items-center gap-1 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200 ${on ? "border-mint bg-mint-soft text-mint-deep" : "border-line-strong text-ink-soft"}`}>
                      {on && <Check size={13} strokeWidth={3} className="pop-in -ml-0.5" />}
                      {c.label}
                    </button>
                  );
                })}
              </div>
              <h2 className="mb-1 mt-9 font-display text-[22px] font-semibold text-ink">What do you do?</h2>
              <p className="mb-3 text-[13px] text-ink-soft">Optional. Some posts and plans are only for students, or for people in tech, say.</p>
              <WorkFields kind={work.kind} fields={work.fields} onChange={setWork} />
            </div>
          )}
        </motion.section>
      </AnimatePresence>

      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-[440px] bg-gradient-to-t from-bg via-bg/95 to-transparent px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
        {step === 0 ? (
          <button onClick={() => go(1)} disabled={!step0Ok}
            className="press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-mint text-lg font-semibold text-white transition-opacity disabled:opacity-40" style={{ boxShadow: "var(--shadow-mint)" }}>
            Next <ArrowRight size={20} />
          </button>
        ) : step === 1 ? (
          <button onClick={() => go(2)} disabled={!valid}
            className="press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-mint text-lg font-semibold text-white transition-opacity disabled:opacity-40" style={{ boxShadow: "var(--shadow-mint)" }}>
            Next <ArrowRight size={20} />
          </button>
        ) : (
          <>
          {error && <p role="alert" className="mb-2 text-center text-[13px] font-semibold text-rose">{error}</p>}
          <button onClick={finish} disabled={!valid || busy}
            className={`press h-14 w-full items-center justify-center gap-2 rounded-2xl bg-mint text-lg font-semibold text-white transition-opacity disabled:opacity-40 ${at ? "flex" : "hidden"}`} style={{ boxShadow: "var(--shadow-mint)" }}>
            {busy ? <Loader2 className="animate-spin" size={20} /> : <><Check size={20} /> Enter Spot</>}
          </button>
          </>
        )}
      </div>
    </main>
  );
}
