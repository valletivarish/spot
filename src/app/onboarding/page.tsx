"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Loader2 } from "lucide-react";
import { DEFAULT_CATEGORIES, COPY } from "@/lib/config";
import { apiPost } from "@/lib/client";
import { Button } from "@/components/ui/Button";
import { SpotPin, SpotWordmark } from "@/components/ui/SpotPin";
import { cn } from "@/lib/utils";

type Step = "phone" | "otp" | "profile";

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // profile
  const [name, setName] = useState("");
  const [gender, setGender] = useState<"female" | "male" | "nonbinary">("female");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [coords, setCoords] = useState<{ lng: number; lat: number } | null>(null);
  const [geo, setGeo] = useState<"idle" | "detecting" | "ok" | "denied">("idle");

  // Detect the user's real location and reverse-geocode it — no fixed list,
  // works anywhere (Hyderabad, Bengaluru, …). Fields stay editable.
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setGeo("detecting");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lng = pos.coords.longitude;
        const lat = pos.coords.latitude;
        setCoords({ lng, lat });
        try {
          const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`);
          const j = await r.json();
          setArea(j.locality || j.city || j.principalSubdivision || "");
          setCity(j.city || j.principalSubdivision || j.countryName || "");
        } catch {
          /* keep coords; user can type their area */
        }
        setGeo("ok");
      },
      () => setGeo("denied"),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, []);

  async function requestOtp() {
    setErr(null); setBusy(true);
    try {
      const r = await apiPost<{ devOtp?: string }>("/api/auth/request-otp", { phone });
      setDevOtp(r.devOtp ?? null);
      setStep("otp");
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  async function verify() {
    setErr(null); setBusy(true);
    try {
      const r = await apiPost<{ user?: unknown; needsOnboarding?: boolean }>("/api/auth/verify", { phone, code });
      if (r.needsOnboarding) setStep("profile");
      else { router.push("/"); router.refresh(); }
    } catch { setErr("That code didn't work. Try 123456."); } finally { setBusy(false); }
  }

  async function finish() {
    setErr(null); setBusy(true);
    try {
      const skills = interests.map((c) => ({ category: c, level: "all-levels" }));
      await apiPost("/api/auth/onboard", { phone, name, gender, neighborhood: area, city, interests, skills, lng: coords?.lng, lat: coords?.lat });
      router.push("/"); router.refresh();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  const toggle = (id: string) =>
    setInterests((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));

  return (
    <div className="flex min-h-dvh flex-col px-6 pb-10 pt-14">
      <SpotWordmark />

      <AnimatePresence mode="wait">
        {step === "phone" && (
          <motion.div key="phone" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="flex flex-1 flex-col">
            <div className="mt-12">
              <div className="mb-5"><SpotPin size={52} /></div>
              <h1 className="font-display text-4xl font-extrabold leading-[1.05] text-ink">{COPY.onboarding.welcome}</h1>
              <p className="mt-3 text-lg text-ink-soft">{COPY.onboarding.welcomeSub}</p>
            </div>
            <div className="mt-auto">
              <label className="text-sm font-bold uppercase tracking-wide text-ink-faint">Mobile number</label>
              <div className="mt-2 flex items-center gap-2 rounded-2xl border border-line-strong bg-surface px-4 py-3.5">
                <span className="font-semibold text-ink-soft">+91</span>
                <span className="h-5 w-px bg-line-strong" />
                <input
                  autoFocus inputMode="numeric" value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="Enter mobile number"
                  className="flex-1 bg-transparent text-lg font-semibold text-ink outline-none placeholder:text-ink-faint placeholder:font-normal"
                />
              </div>
              <p className="mt-2 text-xs text-ink-faint">Your number won&apos;t be shown to anyone. Demo: 9000000001</p>
              {err && <p className="mt-2 text-sm font-semibold text-coral-ink">{err}</p>}
              <Button block size="lg" className="mt-4" disabled={phone.length < 8 || busy} onClick={requestOtp}>
                {busy ? <Loader2 className="animate-spin" size={20} /> : <>Get OTP <ArrowRight size={18} /></>}
              </Button>
            </div>
          </motion.div>
        )}

        {step === "otp" && (
          <motion.div key="otp" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="flex flex-1 flex-col">
            <div className="mt-12">
              <h1 className="font-display text-3xl font-extrabold text-ink">Drop the code</h1>
              <p className="mt-2 text-ink-soft">We sent a 6-digit code to +91 {phone}.</p>
              {devOtp && <p className="mt-1 text-sm font-semibold text-green-ink">Dev code: {devOtp}</p>}
            </div>
            <div className="mt-auto">
              <input
                autoFocus inputMode="numeric" value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="••••••"
                className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-4 text-center font-mono text-2xl tracking-[0.5em] text-ink outline-none focus:border-coral"
              />
              {err && <p className="mt-2 text-sm font-semibold text-coral-ink">{err}</p>}
              <Button block size="lg" className="mt-4" disabled={code.length < 4 || busy} onClick={verify}>
                {busy ? <Loader2 className="animate-spin" size={20} /> : "Verify"}
              </Button>
              <button onClick={() => setStep("phone")} className="mt-3 w-full text-sm font-semibold text-ink-faint">Change number</button>
            </div>
          </motion.div>
        )}

        {step === "profile" && (
          <motion.div key="profile" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="flex flex-1 flex-col">
            <div className="mt-10">
              <h1 className="font-display text-3xl font-extrabold text-ink">Set up your spot</h1>
              <p className="mt-2 text-ink-soft">A few basics so we can find your people nearby.</p>
            </div>
            <div className="mt-6 space-y-5">
              <div>
                <label className="text-sm font-bold text-ink">Your name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tarun"
                  className="mt-1.5 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold text-ink outline-none focus:border-coral" />
              </div>
              <div>
                <label className="text-sm font-bold text-ink">You are</label>
                <div className="mt-1.5 flex gap-2">
                  {([["female", "Woman"], ["male", "Man"], ["nonbinary", "Other"]] as const).map(([g, l]) => (
                    <button key={g} onClick={() => setGender(g)}
                      className={cn("flex-1 rounded-xl border py-2.5 text-sm font-semibold", gender === g ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>{l}</button>
                  ))}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-sm font-bold text-ink">Where are you?</label>
                  {geo === "detecting" && <span className="text-xs font-semibold text-ink-faint">📍 detecting…</span>}
                  {geo === "ok" && <span className="text-xs font-semibold text-green-ink">📍 detected</span>}
                  {geo === "denied" && <span className="text-xs font-semibold text-ink-faint">type your area</span>}
                </div>
                <div className="mt-1.5 space-y-2">
                  <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Your area / locality"
                    className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold text-ink outline-none focus:border-coral" />
                  <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City"
                    className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold text-ink outline-none focus:border-coral" />
                </div>
                <p className="mt-1 text-xs text-ink-faint">We use this to find people &amp; plans within a few km. Edit if it&apos;s off.</p>
              </div>
              <div>
                <label className="text-sm font-bold text-ink">What do you want to do? <span className="text-ink-faint">({interests.length})</span></label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {DEFAULT_CATEGORIES.map((c) => (
                    <button key={c.id} onClick={() => toggle(c.id)}
                      className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", interests.includes(c.id) ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
                      {c.emoji} {c.label}
                    </button>
                  ))}
                </div>
              </div>
              {err && <p className="text-sm font-semibold text-coral-ink">{err}</p>}
            </div>
            <Button block size="lg" className="mt-6" disabled={!name || interests.length === 0 || busy} onClick={finish}>
              {busy ? <Loader2 className="animate-spin" size={20} /> : "Join Spot"}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
