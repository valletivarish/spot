"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Loader2 } from "lucide-react";

export default function Welcome() {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendCode() {
    if (phone.replace(/\D/g, "").length < 6) { setError("Enter a valid number"); return; }
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/auth/start", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone }) });
      if (r.ok) setStep("otp");
      else setError("Could not send the code");
    } finally { setBusy(false); }
  }

  async function verify() {
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/auth/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone, otp }) });
      const d = await r.json();
      if (!r.ok) { setError("That code is not right"); return; }
      router.replace(d.complete ? "/" : "/onboarding");
    } finally { setBusy(false); }
  }

  return (
    <main className="relative z-10 flex min-h-dvh flex-col justify-between px-6 pb-10 pt-[max(3rem,env(safe-area-inset-top))]">
      <div>
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-full bg-rose text-white">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2C8 2 5 5 5 9c0 5.2 7 11 7 11s7-5.8 7-11c0-4-3-7-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>
          </span>
          <span className="font-display text-2xl font-semibold tracking-tight text-ink">Spot</span>
        </motion.div>

        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }} className="mt-14 max-w-[14ch] font-display text-[3rem] font-light leading-[1.02] tracking-tight text-ink text-balance">
          Meet your <span className="italic text-rose">city</span>.
        </motion.h1>
        <p className="mt-3 max-w-[28ch] text-[15px] leading-relaxed text-ink-soft">Friends and dating, in one place, around where you actually are.</p>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.25 }} className="space-y-3">
        {step === "phone" ? (
          <>
            <label className="block text-[12px] font-bold uppercase tracking-wide text-ink-faint">Your phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendCode()}
              placeholder="+91 90000 00000"
              className="h-14 w-full rounded-2xl border border-line-strong bg-surface px-4 text-lg text-ink outline-none placeholder:text-ink-faint focus:border-rose"
            />
            {error && <p className="text-[13px] text-rose">{error}</p>}
            <button onClick={sendCode} disabled={busy} className="press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-rose text-lg font-bold text-white disabled:opacity-50" style={{ boxShadow: "var(--shadow-rose)" }}>
              {busy ? <Loader2 className="animate-spin" size={20} /> : <>Continue <ArrowRight size={20} /></>}
            </button>
          </>
        ) : (
          <>
            <label className="block text-[12px] font-bold uppercase tracking-wide text-ink-faint">Enter the 6 digit code</label>
            <input
              inputMode="numeric"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              onKeyDown={(e) => e.key === "Enter" && verify()}
              placeholder="123456"
              className="tnum h-14 w-full rounded-2xl border border-line-strong bg-surface px-4 text-center text-2xl tracking-[0.4em] text-ink outline-none placeholder:text-ink-faint focus:border-rose"
            />
            <p className="text-[12px] text-ink-faint">Demo code is <span className="tnum font-bold text-ink-soft">123456</span></p>
            {error && <p className="text-[13px] text-rose">{error}</p>}
            <button onClick={verify} disabled={busy || otp.length < 6} className="press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-rose text-lg font-bold text-white disabled:opacity-50" style={{ boxShadow: "var(--shadow-rose)" }}>
              {busy ? <Loader2 className="animate-spin" size={20} /> : "Verify"}
            </button>
            <button onClick={() => { setStep("phone"); setOtp(""); setError(""); }} className="w-full text-center text-[13px] font-medium text-ink-soft">Change number</button>
          </>
        )}
      </motion.div>
    </main>
  );
}
