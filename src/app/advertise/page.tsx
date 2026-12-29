"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, BadgeCheck, Check, Clock, Loader2, MapPin, Megaphone, PhoneCall, ShieldCheck, Sparkles, Users } from "lucide-react";
import { REACHES, type Reach } from "@/lib/adTargeting";
import { BUSINESS_KINDS, MIN_FILL_SECONDS, PROOFS, cleanPhone, looksJunk, proofProblem, type ProofKind } from "@/lib/advertise";
import { haptic } from "@/lib/haptics";

type State = { status: "signed-out" | "none" | "pending" | "approved" | "rejected" | "blocked"; business: { name: string; reason: string } | null; city: string; areas: string[]; name: string; phone: string };

const REACH_ICON = { nearby: MapPin, interest: Sparkles, everyone: Users } as const;
const REACH_EXAMPLE: Record<Reach, string> = {
  nearby: "A cafe in Kondapur shows its offer only to people within 2 km.",
  interest: "A box-cricket turf shows its ad only to people into box cricket.",
  everyone: "A new mall opening shows its ad to everyone in the city.",
};
const RULES = [
  "My business is real, and I can show it to Spot's team on a call.",
  "My ads tell the truth: real prices, real offers, no fake reviews.",
  "No dating, alcohol offers to minors, betting, crypto, loans, or anything adult.",
];
const STEPS = ["Who to reach", "Your business", "Check it's real", "The rules", "Send"];

export default function AdvertisePage() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [s, setS] = useState<State | null>(null);
  const [step, setStep] = useState(-1); // -1 = the intro
  const [reach, setReach] = useState<Reach | "">("");
  const [name, setName] = useState("");
  const [kind, setKind] = useState("");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [contactName, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [proofKind, setProofKind] = useState<ProofKind>("maps");
  const [proof, setProof] = useState("");
  const [about, setAbout] = useState("");
  const [ticks, setTicks] = useState<boolean[]>(RULES.map(() => false));
  const [website, setWebsite] = useState(""); // hidden from people; only bots fill it
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);

  useEffect(() => {
    fetch("/api/advertise")
      .then((r) => r.json())
      .then((d: State) => {
        setS(d);
        setContact((c) => c || d.name || "");
        setPhone((p) => p || d.phone || "");
      })
      .catch(() => setS({ status: "signed-out", business: null, city: "", areas: [], name: "", phone: "" }));
  }, []);

  // the send button counts down until the form has been open long enough to have been read
  useEffect(() => {
    if (step !== 4) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [step]);

  function begin() {
    haptic("tap");
    setStartedAt(Date.now());
    fetch("/api/advertise", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "start" }) }).catch(() => {});
    setStep(0);
  }

  const stepProblem = [
    !reach ? "Choose who should see your ads" : null,
    name.trim().length < 3 || looksJunk(name) ? "Enter your business's real name"
      : !kind ? "Pick what kind of business it is"
      : !area ? "Pick the area it's in"
      : address.trim().length < 10 ? "Enter the full address" : null,
    contactName.trim().length < 2 ? "Who should we call?" : !cleanPhone(phone) ? "Enter a 10-digit mobile number" : proofProblem(proofKind, proof),
    ticks.every(Boolean) ? null : "Tick each rule to go on",
    null,
  ][Math.max(0, step)];
  const waitLeft = step === 4 ? Math.max(0, Math.ceil(MIN_FILL_SECONDS - (now - startedAt) / 1000)) : 0;

  async function send() {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/advertise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "submit", reach, name, kind, area, address, contactName, phone, proofKind, proof, about, agree: ticks.every(Boolean), website }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setErr(d.error ?? "Couldn't send. Try again");
      haptic("success");
      setS((cur) => (cur ? { ...cur, status: "pending", business: { name, reason: "" } } : cur));
      setStep(-1);
    } catch {
      setErr("Couldn't send. Check your connection and try again");
    } finally {
      setBusy(false);
    }
  }

  const field = "w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-mint";
  const chip = (on: boolean) => `press min-h-10 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${on ? "border-mint bg-mint text-[#07130d]" : "border-line-strong bg-surface text-ink-soft"}`;
  const label = "mb-2 mt-5 block px-1 text-[13px] font-semibold text-ink-faint";

  if (!s) return <div role="status" aria-label="Loading" className="grid h-dvh place-items-center"><Loader2 className="animate-spin text-ink-faint" /></div>;

  return (
    <main className="mx-auto min-h-dvh max-w-[480px] px-5 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <button onClick={() => (step > -1 ? setStep(step - 1) : router.back())} aria-label="Back" className="press mb-4 grid size-10 place-items-center rounded-full bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-card)" }}>
        <ArrowLeft size={18} />
      </button>

      {step === -1 ? (
        <Intro s={s} onBegin={begin} />
      ) : (
        <>
          <div className="flex gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
            {STEPS.map((t, i) => <span key={t} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-mint" : "bg-line-strong"}`} />)}
          </div>
          <p className="mt-3 text-[12.5px] font-semibold text-ink-faint">Step {step + 1} of {STEPS.length}</p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} initial={reduce ? { opacity: 0 } : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, x: -16 }} transition={{ duration: 0.25 }}>
              <h1 className="mt-1 font-display text-[28px] font-semibold leading-tight text-ink">{STEPS[step]}</h1>

              {step === 0 && (
                <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Who to reach">
                  {REACHES.map((r) => {
                    const Icon = REACH_ICON[r.id];
                    const on = reach === r.id;
                    return (
                      <button key={r.id} type="button" role="radio" aria-checked={on} onClick={() => setReach(r.id)} className={`press flex w-full gap-3 rounded-3xl border p-4 text-left ${on ? "border-mint bg-mint-soft" : "border-line-strong bg-surface"}`}>
                        <span className={`grid size-10 shrink-0 place-items-center rounded-full ${on ? "bg-mint text-[#07130d]" : "bg-surface-2 text-ink-soft"}`}><Icon size={18} /></span>
                        <span className="min-w-0">
                          <span className="block text-[15.5px] font-semibold text-ink">{r.title}</span>
                          <span className="block text-[13px] text-ink-soft">{r.line}</span>
                          <span className="mt-1 block text-[12.5px] italic text-ink-faint">{REACH_EXAMPLE[r.id]}</span>
                        </span>
                      </button>
                    );
                  })}
                  <p className="px-1 pt-1 text-[12.5px] text-ink-faint">You can change this for each ad later.</p>
                </div>
              )}

              {step === 1 && (
                <div>
                  <label className={label} htmlFor="bname">Business name</label>
                  <input id="bname" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="As on your signboard" className={field} />
                  <p className={label}>What kind</p>
                  <div className="flex flex-wrap gap-2">
                    {BUSINESS_KINDS.map((k) => <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)} className={chip(kind === k.id)}>{k.label}</button>)}
                  </div>
                  <p className={label}>Area in {s.city || "your city"}</p>
                  {s.areas.length ? (
                    <div className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5">
                      {s.areas.map((a) => <button key={a} type="button" aria-pressed={area === a} onClick={() => setArea(a)} className={`${chip(area === a)} shrink-0`}>{a}</button>)}
                    </div>
                  ) : (
                    <input value={area} onChange={(e) => setArea(e.target.value)} aria-label="Area" placeholder="Area" className={field} />
                  )}
                  <label className={label} htmlFor="baddr">Full address</label>
                  <textarea id="baddr" value={address} onChange={(e) => setAddress(e.target.value)} maxLength={200} rows={2} placeholder="Shop no., street, landmark" className={`${field} resize-none`} />
                  <label className={label} htmlFor="babout">What you&apos;d like to promote <span className="font-normal">(optional)</span></label>
                  <input id="babout" value={about} onChange={(e) => setAbout(e.target.value)} maxLength={300} placeholder="Weekend turf slots, a new menu…" className={field} />
                </div>
              )}

              {step === 2 && (
                <div>
                  <p className="mt-2 text-[14px] leading-snug text-ink-soft">One of these, so we know the business is real. We check it before we call you, and never show it to anyone.</p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {PROOFS.map((p) => <button key={p.id} type="button" aria-pressed={proofKind === p.id} onClick={() => { setProofKind(p.id); setProof(""); }} className={`${chip(proofKind === p.id)} rounded-2xl`}>{p.label}</button>)}
                  </div>
                  <label className={label} htmlFor="bproof">{PROOFS.find((p) => p.id === proofKind)!.hint}</label>
                  <input id="bproof" value={proof} onChange={(e) => setProof(e.target.value)} autoCapitalize={proofKind === "maps" ? "off" : "characters"} placeholder={PROOFS.find((p) => p.id === proofKind)!.example} className={field} />
                  {proof && proofProblem(proofKind, proof) && <p className="mt-1.5 px-1 text-[12.5px] text-ember">{proofProblem(proofKind, proof)}</p>}
                  <label className={label} htmlFor="bcontact">Who should we call</label>
                  <input id="bcontact" value={contactName} onChange={(e) => setContact(e.target.value)} maxLength={60} placeholder="Owner or manager's name" className={field} />
                  <label className={label} htmlFor="bphone">Their mobile</label>
                  <input id="bphone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="98480 12345" className={field} />
                  {/* bots fill every field; people never see this one */}
                  <input tabIndex={-1} autoComplete="off" aria-hidden value={website} onChange={(e) => setWebsite(e.target.value)} name="website" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                </div>
              )}

              {step === 3 && (
                <div className="mt-4 space-y-2.5">
                  {RULES.map((r, i) => (
                    <button key={r} type="button" role="checkbox" aria-checked={ticks[i]} onClick={() => setTicks((t) => t.map((v, j) => (j === i ? !v : v)))} className={`press flex w-full items-start gap-3 rounded-2xl border p-4 text-left ${ticks[i] ? "border-mint bg-mint-soft" : "border-line-strong bg-surface"}`}>
                      <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border ${ticks[i] ? "border-mint bg-mint text-[#07130d]" : "border-line-strong"}`}>{ticks[i] && <Check size={13} strokeWidth={3} />}</span>
                      <span className="text-[14px] leading-snug text-ink">{r}</span>
                    </button>
                  ))}
                  <p className="px-1 pt-1 text-[12.5px] leading-snug text-ink-faint">Ads that break these come down, and the money left in your wallet is refunded. People on Spot can hide any ad they don&apos;t want to see.</p>
                </div>
              )}

              {step === 4 && (
                <div className="mt-4 rounded-3xl bg-surface p-4" style={{ boxShadow: "var(--shadow-card)" }}>
                  {[
                    ["Reach", REACHES.find((r) => r.id === reach)?.title ?? ""],
                    ["Business", `${name.trim()} · ${BUSINESS_KINDS.find((k) => k.id === kind)?.label ?? ""}`],
                    ["Where", `${address.trim()}, ${area}, ${s.city}`],
                    ["Proof", `${PROOFS.find((p) => p.id === proofKind)?.label}: ${proof.trim()}`],
                    ["We'll call", `${contactName.trim()} · ${cleanPhone(phone) ?? phone}`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex gap-3 border-b border-line py-2.5 last:border-0">
                      <span className="w-20 shrink-0 text-[13px] font-semibold text-ink-faint">{k}</span>
                      <span className="min-w-0 break-words text-[14px] text-ink">{v}</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {err && <p role="alert" className="mt-4 px-1 text-[13.5px] font-semibold text-rose">{err}</p>}
          <button
            disabled={busy || (step === 4 && waitLeft > 0)}
            onClick={() => {
              if (stepProblem) return setErr(stepProblem);
              setErr("");
              if (step === 3) setNow(Date.now());
              if (step < 4) setStep(step + 1);
              else send();
            }}
            className={`press mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold ${stepProblem || (step === 4 && waitLeft > 0) ? "bg-surface-2 text-ink-faint" : "bg-ink text-bg"}`}
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : step < 4 ? "Continue" : waitLeft > 0 ? `Check the details · ${waitLeft}s` : "Send for review"}
          </button>
        </>
      )}
    </main>
  );
}

function Intro({ s, onBegin }: { s: State; onBegin: () => void }) {
  return (
    <div>
      <span className="grid size-12 place-items-center rounded-2xl bg-mint-soft text-mint-deep"><Megaphone size={22} /></span>
      <h1 className="mt-4 font-display text-[34px] font-semibold leading-[1.05] tracking-tight text-ink">Advertise on Spot</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">Reach people who are out making plans, near your door or into exactly what you offer. Ads on Spot are quiet, labelled, and easy to hide, so people trust them.</p>

      <div className="mt-6 space-y-2.5">
        {REACHES.map((r) => {
          const Icon = REACH_ICON[r.id];
          return (
            <div key={r.id} className="flex gap-3 rounded-3xl bg-surface p-4" style={{ boxShadow: "var(--shadow-card)" }}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint-soft text-mint-deep"><Icon size={18} /></span>
              <span>
                <span className="block text-[15.5px] font-semibold text-ink">{r.title}</span>
                <span className="block text-[13px] text-ink-soft">{REACH_EXAMPLE[r.id]}</span>
              </span>
            </div>
          );
        })}
      </div>

      <h2 className="mt-8 font-display text-[20px] font-semibold text-ink">How it works</h2>
      <ol className="mt-3 space-y-3">
        {[
          [ShieldCheck, "Apply", "Five short steps, with a GSTIN, FSSAI, Udyam number or your Google Maps listing."],
          [PhoneCall, "We call you", "Someone from Spot calls the number you give, usually within 2 working days."],
          [BadgeCheck, "Go live", "Top up your wallet, write your ad, and pay only when someone taps it."],
        ].map(([Icon, t, line], i) => {
          const I = Icon as typeof ShieldCheck;
          return (
            <li key={i} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-soft"><I size={16} /></span>
              <span><span className="block text-[14.5px] font-semibold text-ink">{t as string}</span><span className="block text-[13px] text-ink-soft">{line as string}</span></span>
            </li>
          );
        })}
      </ol>

      <div className="mt-8">
        {s.status === "signed-out" ? (
          <>
            <Link href="/welcome" className="press flex h-[52px] w-full items-center justify-center rounded-full bg-ink text-[16px] font-semibold text-bg">Sign in to apply</Link>
            <p className="mt-2 text-center text-[12.5px] text-ink-faint">Applications need a Spot account with a verified phone.</p>
          </>
        ) : s.status === "approved" ? (
          <Link href="/business/ads" className="press flex h-[52px] w-full items-center justify-center rounded-full bg-ink text-[16px] font-semibold text-bg">Go to {s.business?.name ?? "your"} ads</Link>
        ) : s.status === "pending" ? (
          <div role="status" className="flex gap-3 rounded-3xl bg-mint-soft p-4">
            <Clock size={20} className="mt-0.5 shrink-0 text-mint-deep" />
            <p className="text-[14px] leading-snug text-ink"><b>{s.business?.name}</b> is with our team. We&apos;ll call you soon, and you&apos;ll get a note here once it&apos;s approved.</p>
          </div>
        ) : s.status === "blocked" ? (
          <p className="rounded-3xl bg-surface-2 p-4 text-[14px] text-ink-soft">We couldn&apos;t approve your earlier applications. To try again, write to ads@spot.app.</p>
        ) : (
          <>
            {s.status === "rejected" && <p className="mb-3 rounded-3xl bg-rose-soft p-4 text-[13.5px] text-ink">We couldn&apos;t approve {s.business?.name}{s.business?.reason ? `: ${s.business.reason}` : ""}. You can apply once more.</p>}
            <button onClick={onBegin} className="press flex h-[52px] w-full items-center justify-center rounded-full bg-ink text-[16px] font-semibold text-bg">Apply to advertise</button>
            <p className="mt-2 text-center text-[12.5px] text-ink-faint">Takes about 3 minutes. No payment until you&apos;re approved.</p>
          </>
        )}
      </div>
    </div>
  );
}
