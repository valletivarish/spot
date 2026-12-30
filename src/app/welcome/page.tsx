"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { takeNext } from "@/lib/nextPath";
import { motion, AnimatePresence, useAnimationControls, useReducedMotion } from "framer-motion";
import { ArrowRight, Loader2 } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { LogoMark, LogoPulse } from "@/components/Logo";

const EASE = [0.16, 1, 0.3, 1] as const;

export default function Welcome() {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dir, setDir] = useState(1);
  const [focused, setFocused] = useState(false);
  const [demoCode, setDemoCode] = useState("");
  const otpRef = useRef<HTMLInputElement>(null);
  const shake = useAnimationControls();
  const reduce = useReducedMotion();
  const slide = reduce ? 0 : 36;

  async function sendCode() {
    if (busy) return;
    // same rule as the server: an Indian mobile, 10 digits starting 6 to 9, with an optional +91 or 0
    if (!/^(?:\+?91|0)?[6-9]\d{9}$/.test(phone.replace(/[\s().\p{Pd}\p{Cf}]/gu, ""))) { setError("Enter a 10-digit Indian mobile number"); return; }
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/auth/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setDemoCode(d.demoCode ?? ""); setDir(1); setStep("otp"); }
      else setError(typeof d.error === "string" && d.error ? d.error : "Could not send the code");
    } catch {
      setError("No connection. Check your internet and try again");
    } finally { setBusy(false); }
  }

  async function verify() {
    if (busy || otp.length < 6) return;
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/auth/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone, otp }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(typeof d.error === "string" && d.error ? d.error : "That code is not right");
        haptic("warning");
        if (!reduce) shake.start({ x: [0, -10, 10, -7, 7, -3, 0], transition: { duration: 0.38, ease: "easeInOut" } });
        return;
      }
      haptic("success");
      router.push(d.complete ? takeNext("/meet") : "/onboarding");
    } catch {
      setError("No connection. Check your internet and try again");
    } finally { setBusy(false); }
  }

  return (
    <main className="theme-day relative z-10 flex min-h-dvh flex-col justify-between overflow-hidden bg-bg px-6 pb-8 pt-[max(1.5rem,env(safe-area-inset-top))] text-ink">
      <div>
        <div className="flex items-center gap-2">
          <LogoMark />
          <span className="font-display text-2xl font-semibold tracking-tight">Spot</span>
        </div>
        <Around />
        <motion.h1 initial={{ opacity: 0, y: reduce ? 0 : 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.08, ease: EASE }} className="font-display text-[clamp(2.2rem,10vw,2.7rem)] font-semibold leading-[1.04] tracking-tight text-balance">
          Your people are closer than you think
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: reduce ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.18, ease: EASE }} className="mt-3 max-w-[34ch] text-[15px] leading-relaxed text-ink-soft">
          Plans, groups and new friends around you, in any city or town in India.
        </motion.p>
      </div>

      <motion.div className="mt-7" initial={{ opacity: 0, y: reduce ? 0 : 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.28, ease: EASE }}>
        {/* two-step progress: the second bar fills when the code is sent */}
        <div className="mb-5 flex items-center gap-1.5" aria-label={`Step ${step === "phone" ? 1 : 2} of 2`}>
          {[0, 1].map((i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-line-strong">
              <motion.span
                className="block h-full origin-left rounded-full bg-mint"
                initial={false}
                animate={{ scaleX: i === 0 || step === "otp" ? 1 : 0 }}
                transition={{ duration: 0.45, ease: EASE }}
              />
            </span>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: d * slide }),
              center: { opacity: 1, x: 0, transition: { duration: 0.32, ease: EASE } },
              exit: (d: number) => ({ opacity: 0, x: d * -slide, transition: { duration: 0.16, ease: [0.4, 0, 1, 1] } }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            onAnimationComplete={(def) => def === "center" && step === "otp" && otpRef.current?.focus()}
            className="space-y-3"
          >
            {step === "phone" ? (
              <>
                <label htmlFor="phone" className="block text-[13px] font-semibold text-ink-faint">Your phone</label>
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendCode()}
                  placeholder="+91 90000 00000"
                  className="h-14 w-full rounded-2xl border border-line-strong bg-surface px-4 text-lg text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-mint"
                />
                <ErrorLine error={error} />
                <button onClick={sendCode} disabled={busy} className="press flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-mint text-lg font-semibold text-white disabled:opacity-50" style={{ boxShadow: "var(--shadow-mint)" }}>
                  {busy ? <Loader2 className="animate-spin" size={20} /> : <>Continue <ArrowRight size={20} /></>}
                </button>
              </>
            ) : (
              <>
                <label htmlFor="otp" className="block text-[13px] font-semibold text-ink-faint">Enter the 6 digit code</label>
                <motion.div animate={shake} className="relative">
                  {/* one real input (keeps paste + SMS autofill) laid over six display boxes */}
                  <input
                    id="otp"
                    ref={otpRef}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 6)); if (error) setError(""); }}
                    onKeyDown={(e) => e.key === "Enter" && verify()}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    className="absolute inset-0 z-10 w-full cursor-text text-[16px] opacity-0"
                    aria-describedby="otp-hint"
                  />
                  <div className="grid grid-cols-6 gap-2" aria-hidden>
                    {Array.from({ length: 6 }, (_, i) => {
                      const d = otp[i];
                      const active = focused && i === Math.min(otp.length, 5);
                      return (
                        <div
                          key={i}
                          className={`tnum grid h-14 place-items-center rounded-2xl border bg-surface font-display text-2xl text-ink transition-colors duration-200 ${
                            error ? "border-rose" : active ? "border-mint" : d ? "border-ink-faint" : "border-line-strong"
                          }`}
                        >
                          {d ? (
                            <span key={d + i} className="pop-in">{d}</span>
                          ) : active ? (
                            <span className="h-6 w-px animate-pulse bg-mint" />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
                {demoCode && <p id="otp-hint" className="text-[12px] text-ink-faint">Demo code is <span className="tnum font-semibold text-ink-soft">{demoCode}</span></p>}
                <ErrorLine error={error} />
                <button onClick={verify} disabled={busy || otp.length < 6} className="press flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-mint text-lg font-semibold text-white disabled:opacity-50" style={{ boxShadow: "var(--shadow-mint)" }}>
                  {busy ? <Loader2 className="animate-spin" size={20} /> : "Verify"}
                </button>
                <button onClick={() => { setDir(-1); setStep("phone"); setOtp(""); setError(""); }} className="press w-full py-1 text-center text-[13px] font-medium text-ink-soft">Change number</button>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </main>
  );
}

function ErrorLine({ error }: { error: string }) {
  return (
    <AnimatePresence initial={false}>
      {error && (
        <motion.p
          role="alert"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          transition={{ duration: 0.2, ease: EASE }}
          className="text-[13px] text-rose"
        >
          {error}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

const NEARBY = [
  { src: "cafe-1", at: "left-[4%] top-[16%] size-[68px]" },
  { src: "box-cricket", at: "right-[5%] top-[4%] size-[76px]" },
  { src: "hiking", at: "left-[13%] bottom-[2%] size-[60px]" },
  { src: "music-jam", at: "right-[11%] bottom-[6%] size-[64px]" },
];

/** What Spot does, in one picture: you in the middle, things to join around you. */
function Around() {
  return (
    <div aria-hidden className="relative mx-auto my-6 h-[clamp(150px,27dvh,232px)] w-full max-w-[340px]">
      <LogoPulse className="absolute! inset-0 m-auto size-16" />
      {NEARBY.map((n, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={n.src} src={`/img/covers/${n.src}-s.webp`} alt="" className={`pop-in absolute rounded-full object-cover ring-4 ring-surface ${n.at}`} style={{ animationDelay: `${0.45 + i * 0.12}s`, animationFillMode: "backwards", boxShadow: "var(--shadow-card)" }} />
      ))}
    </div>
  );
}
