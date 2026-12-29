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
import { Loader2, Check, ArrowRight, ArrowLeft, LocateFixed, MapPin } from "lucide-react";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { areasOf } from "@/lib/geo";
import { CITIES, cityByName } from "@/lib/cities";
import { locateMe } from "@/lib/locate";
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
  { title: "About you", line: "This shapes who and what you see, in both worlds." },
  { title: "What are you into?", line: "Pick up to 8. We use these to find plans and people for you." },
  { title: "Where are you?", line: "Spot works across India. Plans, groups and people near you show up first; only your area is shown to others." },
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
  const [place, setPlace] = useState(""); // the area you're in, once found or picked
  const [city, setCity] = useState(""); // your city, from your location or picked
  const [elsewhere, setElsewhere] = useState(false); // a city we don't list yet
  const [finding, setFinding] = useState(false);
  const [tenure, setTenure] = useState<Tenure | "">("");
  const [placeErr, setPlaceErr] = useState("");
  const reduce = useReducedMotion();
  const slide = reduce ? 0 : 40;
  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };

  async function useMyLocation() {
    setFinding(true);
    setPlaceErr("");
    try {
      const at = await locateMe();
      setPlace(at.neighborhood || "");
      setCity(at.city || "");
      setElsewhere(!!at.city && !cityByName(at.city));
    } catch (e) {
      setPlaceErr((e as Error).message + " Or pick your city below.");
    } finally {
      setFinding(false);
    }
  }

  // no GPS? the middle of the city, or of the area you pick, is close enough for "near you"
  async function saveSpot(lng: number, lat: number, cityName: string, area?: string) {
    setPlaceErr("");
    const r = await fetch("/api/me/location", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lat, lng, city: cityName, neighborhood: area }),
    }).catch(() => null);
    if (!r?.ok) {
      const d = await r?.json().catch(() => null);
      setPlaceErr(typeof d?.error === "string" && d.error.length < 120 ? d.error : "Couldn't save that. Try again.");
      return false;
    }
    return true;
  }
  async function pickCity(name: string) {
    const c = cityByName(name);
    if (!c) return;
    haptic("tick");
    setElsewhere(false);
    setCity(c.name);
    setPlace("");
    if (!(await saveSpot(c.center[0], c.center[1], c.name))) setCity("");
  }
  async function pickArea(name: string) {
    const n = areasOf(city).find((x) => x.name === name);
    if (!n) return;
    haptic("tick");
    setPlace(name);
    if (!(await saveSpot(n.center[0], n.center[1], n.city, n.name))) setPlace("");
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
        body: JSON.stringify({ name, gender: gender || "unspecified", dob: toDob(dob), privacy, workKind: work.kind || undefined, fields: work.fields, interests, cityTenure: tenure || undefined, city: elsewhere ? city : undefined }),
      }).catch(() => null);
      if (!r?.ok) {
        haptic("warning");
        const why = (await r?.json().catch(() => null))?.error;
        setError(r?.status === 401 ? "Your sign-in ran out. Sign in again" : r ? (why ?? "Couldn't save that. Check your details") : "No connection. Try again");
        return;
      }
      sessionStorage.removeItem(DRAFT);
      router.replace(takeNext("/"));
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
                className="block h-full origin-left rounded-full bg-rose"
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
                  className="h-13 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3.5 text-[16px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-rose" />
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

              <DobFields value={dob} onChange={setDob} />

              <div>
                <p className="mb-2 text-[13px] font-semibold text-ink-faint">Your account</p>
                <PrivacyChoice value={privacy} onChange={setPrivacy} />
              </div>
            </div>
          ) : step === 2 ? (
            <div className="mt-8 space-y-6">
              <button
                onClick={useMyLocation}
                disabled={finding}
                className={`press flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${city && !elsewhere ? "border-rose bg-rose-soft" : "border-line-strong bg-surface"}`}
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-rose text-white">
                  {finding ? <Loader2 size={19} className="animate-spin" /> : city ? <Check size={19} strokeWidth={3} /> : <LocateFixed size={19} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-ink">{city ? `You're in ${[place, city].filter(Boolean).join(", ")}` : "Use my location"}</span>
                  <span className="block text-[13px] text-ink-soft">{city ? "Tap to find you again" : "Best for plans within 5 to 10 km"}</span>
                </span>
              </button>
              {placeErr && <p role="alert" className="text-[13px] font-semibold text-rose">{placeErr}</p>}

              <div>
                <p className="mb-3 text-[13px] font-semibold text-ink-faint">Or pick your city</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Your city">
                  {CITIES.map((c) => (
                    <button key={c.id} role="radio" aria-checked={!elsewhere && city === c.name} onClick={() => pickCity(c.name)}
                      className={`press rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200 ${!elsewhere && city === c.name ? "border-rose bg-rose-soft text-rose" : "border-line-strong text-ink-soft"}`}>
                      {c.name}
                    </button>
                  ))}
                  <button role="radio" aria-checked={elsewhere} onClick={() => { haptic("tick"); setElsewhere(true); setCity(""); setPlace(""); }}
                    className={`press rounded-full border border-dashed px-3.5 py-2 text-[13px] font-semibold ${elsewhere ? "border-rose bg-rose-soft text-rose" : "border-line-strong text-ink-soft"}`}>
                    Somewhere else
                  </button>
                </div>
                {elsewhere && (
                  <input
                    autoFocus
                    value={city}
                    onChange={(e) => setCity(e.target.value.replace(/[^\p{L} .'-]/gu, "").slice(0, 60))}
                    placeholder="Your city, e.g. Indore"
                    aria-label="Your city"
                    className="mt-3 h-12 w-full rounded-2xl border border-line-strong bg-surface px-4 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-rose"
                  />
                )}
              </div>

              {!elsewhere && areasOf(city).length > 0 && (
                <div>
                  <p className="mb-3 text-[13px] font-semibold text-ink-faint">Your area in {city} <span className="font-normal">· optional</span></p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Your area">
                    {areasOf(city).map((n) => (
                      <button key={n.id} role="radio" aria-checked={place === n.name} onClick={() => pickArea(n.name)}
                        className={`press flex items-center gap-1 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200 ${place === n.name ? "border-rose bg-rose-soft text-rose" : "border-line-strong text-ink-soft"}`}>
                        {place === n.name && <MapPin size={13} className="-ml-0.5" />}
                        {n.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {city.trim() && (
                <div>
                  <p className="mb-3 text-[13px] font-semibold text-ink-faint">How long have you been in {city.trim()}?</p>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="How long you've been in the city">
                    {TENURES.map((t) => (
                      <button key={t.id} role="radio" aria-checked={tenure === t.id} onClick={() => { haptic("tick"); setTenure(tenure === t.id ? "" : t.id); }}
                        className={`press rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200 ${tenure === t.id ? "border-rose bg-rose-soft text-rose" : "border-line-strong text-ink-soft"}`}>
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
            className="press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-rose text-lg font-semibold text-white transition-opacity disabled:opacity-40" style={{ boxShadow: "var(--shadow-rose)" }}>
            Next <ArrowRight size={20} />
          </button>
        ) : step === 1 ? (
          <button onClick={() => go(2)} disabled={!valid}
            className="press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-rose text-lg font-semibold text-white transition-opacity disabled:opacity-40" style={{ boxShadow: "var(--shadow-rose)" }}>
            Next <ArrowRight size={20} />
          </button>
        ) : (
          <>
          {error && <p role="alert" className="mb-2 text-center text-[13px] font-semibold text-rose">{error}</p>}
          {!city.trim() && (
            <p className="mb-2 text-center text-[12.5px] text-ink-faint">Pick your city so we can show what&apos;s near you.</p>
          )}
          <button onClick={finish} disabled={!valid || busy || city.trim().length < 2}
            className="press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-rose text-lg font-semibold text-white transition-opacity disabled:opacity-40" style={{ boxShadow: "var(--shadow-rose)" }}>
            {busy ? <Loader2 className="animate-spin" size={20} /> : <><Check size={20} /> Enter Spot</>}
          </button>
          </>
        )}
      </div>
    </main>
  );
}
