"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, EyeOff, Heart, Loader2, Lock, ShieldCheck, UsersRound } from "lucide-react";
import { DatingDetailsEditor } from "@/components/DatingDetailsEditor";
import { haptic } from "@/lib/haptics";
import { PLEDGES } from "@/lib/datingAccess";
import type { DatingDetails } from "@/lib/datingProfile";

const STEPS = ["intro", "basics", "intent", "everyday", "prompt", "promise"] as const;
type Step = (typeof STEPS)[number];

const GENDERS = [
  { key: "female", label: "Woman" },
  { key: "male", label: "Man" },
  { key: "nonbinary", label: "Nonbinary" },
];
const SEEKING = [
  { key: "women", label: "Women" },
  { key: "men", label: "Men" },
  { key: "everyone", label: "Everyone" },
];
// a short list to start with; the full library is on the profile page later
const STARTER_PROMPTS = ["My ideal first date", "Best chai in the city is at", "Together, we could", "Green flag I look for", "A perfect Sunday looks like", "I geek out on"];

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={() => {
        haptic("tick");
        onClick();
      }}
      className={`press flex-1 rounded-2xl border py-3.5 text-[15px] font-semibold transition-colors ${on ? "border-rose bg-rose text-white" : "border-white/12 bg-white/[0.04] text-ink-soft"}`}
    >
      {children}
    </button>
  );
}

/**
 * The way into Dating. Spot is for friends first, so this is deliberate: a few steps,
 * the who-and-what, and a promise, before anyone sees your card or you see theirs.
 */
export default function JoinDating() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [step, setStep] = useState<Step>("intro");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [seeking, setSeeking] = useState("");
  const [details, setDetails] = useState<DatingDetails>({});
  const [prompt, setPrompt] = useState({ q: STARTER_PROMPTS[0], a: "" });
  const [pledges, setPledges] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/me/dating")
      .then((r) => r.json())
      .then((d) => {
        if (d.status && d.status !== "new") return router.replace("/dating");
        if (d.age) setAge(String(d.age));
        if (["female", "male", "nonbinary"].includes(d.gender)) setGender(d.gender);
        if (d.seeking) setSeeking(d.seeking);
      })
      .catch(() => {});
  }, [router]);

  const i = STEPS.indexOf(step);
  const go = (s: Step) => {
    setErr("");
    setStep(s);
  };
  const next = () => go(STEPS[Math.min(i + 1, STEPS.length - 1)]);
  const back = () => (i === 0 ? router.push("/meet") : go(STEPS[i - 1]));
  const ageN = Number(age);
  const under = age !== "" && Number.isFinite(ageN) && ageN < 18;

  async function join() {
    setBusy(true);
    setErr("");
    const r = await fetch("/api/me/dating", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ join: { age: ageN, gender, seeking, details, prompts: prompt.a.trim() ? [prompt] : [], pledges: [...pledges] } }),
    }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok) {
      haptic("warning");
      return setErr(d?.error ?? "Couldn't connect. Try again");
    }
    haptic("success");
    router.replace("/dating");
  }

  const canNext =
    step === "basics" ? ageN >= 18 && ageN <= 99 && !!gender && !!seeking : step === "promise" ? pledges.size === PLEDGES.length : true;

  return (
    <main className="relative flex min-h-dvh flex-col px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        <button onClick={back} aria-label={i === 0 ? "Back to Spot" : "Back"} className="press grid size-10 place-items-center rounded-full bg-white/[0.06] text-ink">
          <ArrowLeft size={19} />
        </button>
        {i > 0 && (
          <div className="flex flex-1 gap-1.5" aria-label={`Step ${i} of ${STEPS.length - 1}`}>
            {STEPS.slice(1).map((s, k) => (
              <span key={s} className={`h-1 flex-1 rounded-full transition-colors ${k < i ? "bg-rose" : "bg-white/12"}`} />
            ))}
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.section
          key={step}
          initial={{ opacity: 0, x: reduce ? 0 : 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: reduce ? 0 : -24 }}
          transition={{ duration: 0.22 }}
          className="mt-6 flex-1"
        >
          {step === "intro" && (
            <>
              <span className="grid size-14 place-items-center rounded-full bg-rose/15 text-rose">
                <Heart size={26} />
              </span>
              <h1 className="mt-5 font-display text-[34px] font-normal leading-[1.05] text-ink">Dating on Spot</h1>
              <p className="mt-3 text-[15.5px] leading-relaxed text-ink-soft">
                Spot is for finding your people. If you&apos;d also like to meet someone, there&apos;s a quieter, separate space for that.
              </p>
              <ul className="mt-6 space-y-4">
                {[
                  { Icon: Lock, t: "Separate from Friends", l: "Your dating card is only seen by people who joined Dating too." },
                  { Icon: EyeOff, t: "Private", l: "Friends, groups and plans never show that you're on Dating." },
                  { Icon: UsersRound, t: "Built on real life", l: "See what you share: plans you were both at, friends in common." },
                  { Icon: ShieldCheck, t: "Leave any time", l: "Pause or leave from Settings. Nothing follows you back to Friends." },
                ].map(({ Icon, t, l }) => (
                  <li key={t} className="flex gap-3">
                    <Icon size={20} className="mt-0.5 shrink-0 text-rose" />
                    <span>
                      <span className="block text-[15px] font-semibold text-ink">{t}</span>
                      <span className="block text-[13.5px] leading-snug text-ink-faint">{l}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {step === "basics" && (
            <>
              <h1 className="font-display text-[30px] font-normal leading-tight text-ink">First, the basics</h1>
              <p className="mt-2 text-[14.5px] text-ink-soft">Dating on Spot is for adults only.</p>
              <label className="mt-6 block text-[13px] font-semibold text-ink-soft" htmlFor="age">
                Your age
              </label>
              <input
                id="age"
                inputMode="numeric"
                value={age}
                onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 2))}
                placeholder="26"
                className="tnum mt-2 h-14 w-28 rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-[22px] font-semibold text-ink outline-none focus:border-rose/60"
              />
              {under && <p className="mt-2 text-[13.5px] font-semibold text-rose">Dating is for 18 and over. Friends on Spot is all yours.</p>}
              <p className="mb-2 mt-6 text-[13px] font-semibold text-ink-soft">I am</p>
              <div className="flex gap-2" role="radiogroup">
                {GENDERS.map((g) => (
                  <Choice key={g.key} on={gender === g.key} onClick={() => setGender(g.key)}>
                    {g.label}
                  </Choice>
                ))}
              </div>
              <p className="mb-2 mt-6 text-[13px] font-semibold text-ink-soft">I&apos;d like to meet</p>
              <div className="flex gap-2" role="radiogroup">
                {SEEKING.map((g) => (
                  <Choice key={g.key} on={seeking === g.key} onClick={() => setSeeking(g.key)}>
                    {g.label}
                  </Choice>
                ))}
              </div>
            </>
          )}

          {step === "intent" && (
            <>
              <h1 className="font-display text-[30px] font-normal leading-tight text-ink">What brings you here?</h1>
              <p className="mb-5 mt-2 text-[14.5px] text-ink-soft">Saying it up front saves everyone time. You can change it later.</p>
              <DatingDetailsEditor value={details} onChange={setDetails} only="work" />
            </>
          )}

          {step === "everyday" && (
            <>
              <h1 className="font-display text-[30px] font-normal leading-tight text-ink">Your everyday</h1>
              <p className="mb-5 mt-2 text-[14.5px] text-ink-soft">The things people usually ask on a first date. Share only what you like.</p>
              <DatingDetailsEditor value={details} onChange={setDetails} only="life" />
            </>
          )}

          {step === "prompt" && (
            <>
              <h1 className="font-display text-[30px] font-normal leading-tight text-ink">Give them something to reply to</h1>
              <p className="mb-5 mt-2 text-[14.5px] text-ink-soft">One answer is enough to start a conversation. Add more later.</p>
              <div className="flex flex-wrap gap-2">
                {STARTER_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    aria-pressed={prompt.q === q}
                    onClick={() => setPrompt({ ...prompt, q })}
                    className={`press rounded-full border px-3.5 py-2 text-[13.5px] font-semibold ${prompt.q === q ? "border-rose bg-rose text-white" : "border-white/12 bg-white/[0.04] text-ink-soft"}`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <div className="mt-5 rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
                <p className="text-[13px] font-semibold text-ink-faint">{prompt.q}</p>
                <textarea
                  value={prompt.a}
                  onChange={(e) => setPrompt({ ...prompt, a: e.target.value.slice(0, 120) })}
                  rows={3}
                  placeholder="Your answer"
                  className="mt-1.5 w-full resize-none bg-transparent font-display text-[20px] leading-snug text-ink outline-none placeholder:text-ink-faint"
                />
              </div>
            </>
          )}

          {step === "promise" && (
            <>
              <h1 className="font-display text-[30px] font-normal leading-tight text-ink">The Spot promise</h1>
              <p className="mb-5 mt-2 text-[14.5px] text-ink-soft">Everyone in Dating agreed to this. It&apos;s what keeps it a good place to be.</p>
              <div className="space-y-2.5">
                {PLEDGES.map((p) => {
                  const on = pledges.has(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => {
                        haptic("tick");
                        const n = new Set(pledges);
                        if (on) n.delete(p.id);
                        else n.add(p.id);
                        setPledges(n);
                      }}
                      className={`press flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors ${on ? "border-rose bg-rose/10" : "border-white/10 bg-white/[0.04]"}`}
                    >
                      <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 ${on ? "border-rose bg-rose text-white" : "border-white/25"}`}>
                        {on && <Check size={14} strokeWidth={3} />}
                      </span>
                      <span>
                        <span className="block text-[15.5px] font-semibold text-ink">{p.title}</span>
                        <span className="block text-[13.5px] leading-snug text-ink-faint">{p.line}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </motion.section>
      </AnimatePresence>

      <div className="pt-6">
        {err && <p role="alert" className="mb-3 text-center text-[13.5px] font-semibold text-rose">{err}</p>}
        <button
          disabled={!canNext || busy}
          onClick={step === "promise" ? join : next}
          className="press flex h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff6a8b] to-rose-deep text-[16px] font-semibold text-white transition-opacity disabled:opacity-35"
          style={{ boxShadow: canNext ? "var(--shadow-rose)" : undefined }}
        >
          {busy && <Loader2 size={18} className="animate-spin" />}
          {step === "intro" ? "Set up my dating profile" : step === "promise" ? "I promise. Enter Dating" : "Continue"}
        </button>
        {step === "intro" ? (
          <Link href="/meet" className="press mt-2 block py-2 text-center text-[14px] font-semibold text-ink-soft">
            Not now, back to Friends
          </Link>
        ) : (step === "everyday" || step === "prompt") ? (
          <button onClick={next} className="press mt-2 block w-full py-2 text-center text-[14px] font-semibold text-ink-soft">
            Skip for now
          </button>
        ) : null}
      </div>
    </main>
  );
}
