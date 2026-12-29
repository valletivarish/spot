"use client";

import { useEffect, useState, useCallback } from "react";
import { animate, motion, AnimatePresence, useReducedMotion, useMotionValue, useTransform } from "framer-motion";
import { Loader2, Megaphone, Wallet, Plus } from "lucide-react";
import { Skeleton, CardSkeleton } from "@/components/Skeleton";
import { MAX_AD_INTERESTS, RADIUS_CHOICES, REACHES, type Reach } from "@/lib/adTargeting";
import { DEFAULT_CATEGORIES } from "@/lib/config";

const CATS = DEFAULT_CATEGORIES as { id: string; label: string }[];

type Ad = { id: string; headline: string; status: string; rateCents: number; budgetCents: number; spentCents: number; clicks: number };
type Data = { hasBusiness: boolean; business?: { name: string; walletBalanceCents: number; city: string; neighborhood: string; hasLocation?: boolean }; ads?: Ad[] };

const rupees = (c: number) => `Rs ${(c / 100).toLocaleString("en-IN")}`;
const TONE: Record<string, string> = { pending: "bg-ember/20 text-ember", active: "bg-mint-soft text-mint", paused: "bg-surface-2 text-ink-soft", rejected: "bg-rose-soft text-rose" };

const EASE = [0.16, 1, 0.3, 1] as const;

// Counts from the last shown value to the new one; renders through format().
function CountUp({ value, format = String }: { value: number; format?: (n: number) => string }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (n) => format(Math.round(n)));
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) { mv.set(value); return; }
    const c = animate(mv, value, { duration: 0.8, ease: EASE });
    return () => c.stop();
  }, [mv, value, reduce]);
  return <motion.span className="tnum">{text}</motion.span>;
}

function StatusChip({ status }: { status: string }) {
  return (
    <span className="relative inline-grid shrink-0">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={status}
          initial={{ opacity: 0, scale: 0.9, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: -4, transition: { duration: 0.12 } }}
          transition={{ type: "spring", duration: 0.35, bounce: 0.25 }}
          className={`rounded-full px-2 py-0.5 text-[12px] font-semibold capitalize ${TONE[status] ?? "bg-surface-2 text-ink-soft"}`}
        >
          {status}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function BusinessAds() {
  const [data, setData] = useState<Data | null>(null);
  const [open, setOpen] = useState(false);
  const [headline, setHeadline] = useState("");
  const [body, setBody] = useState("");
  const [ctaLabel, setCta] = useState("Claim offer");
  const [reach, setReach] = useState<Reach>("nearby");
  const [radiusKm, setRadius] = useState<number>(5);
  const [interests, setInterests] = useState<string[]>([]);
  const [allIndia, setAllIndia] = useState(false);
  const [rate, setRate] = useState(500);
  const [budget, setBudget] = useState(200000);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const [loadFailed, setLoadFailed] = useState(false);
  const load = useCallback(() => {
    fetch("/api/business/ads")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setData)
      // a failed load is not "no business": say so and offer a retry
      .catch(() => setLoadFailed(true));
  }, []);
  useEffect(() => { load(); }, [load]);

  const problem =
    !headline.trim() ? "Add a headline"
    : !(rate >= 100 && rate <= 5000) ? "Per click must be Rs 1 to Rs 50"
    : !(budget >= 10000 && budget <= 10000000) ? "Budget must be Rs 100 to Rs 1,00,000"
    : link.trim() && !/^https:\/\/\S+\.\S+$/.test(link.trim()) ? "Link must start with https://"
    : reach === "interest" && !interests.length ? "Pick at least one interest"
    : "";

  async function create() {
    if (problem) return;
    setBusy(true);
    setNote(null);
    try {
      const r = await fetch("/api/business/ads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ headline, body, ctaLabel, ctaHref: link.trim(), reach, radiusKm, interests, allIndia, rateCents: rate, budgetCents: budget }),
      }).catch(() => null);
      const d = await r?.json().catch(() => null);
      if (!r?.ok) return setNote({ ok: false, text: d?.error ?? "Couldn't submit. Try again" });
      setOpen(false); setHeadline(""); setBody(""); setLink("");
      setNote({ ok: true, text: "Submitted. Your ad goes live once it's approved" });
      load();
    } finally {
      setBusy(false);
    }
  }

  if (!data && loadFailed)
    return (
      <main className="grid h-dvh place-items-center px-8 text-center text-ink-soft">
        <div>
          <h1 className="mb-2 font-display text-2xl font-semibold text-ink">Spot Ads</h1>
          <p>Couldn&apos;t load your ads. Check your connection and try again.</p>
          <button onClick={() => { setLoadFailed(false); load(); }} className="press mt-4 inline-flex h-11 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-bg">Try again</button>
        </div>
      </main>
    );
  if (!data) {
    return (
      <main role="status" aria-label="Loading" className="min-h-dvh px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <Skeleton className="size-9 rounded-2xl" />
          <div className="space-y-1.5"><Skeleton className="h-6 w-40" /><Skeleton className="h-3 w-16" /></div>
        </div>
        <Skeleton className="mt-4 h-[78px] w-full rounded-3xl" />
        <Skeleton className="mt-4 h-[52px] w-full rounded-2xl" />
        <Skeleton className="mb-2 mt-6 h-3 w-20" />
        <div className="space-y-3"><CardSkeleton /><CardSkeleton /></div>
      </main>
    );
  }
  if (!data.hasBusiness)
    return (
      <main className="grid h-dvh place-items-center px-8 text-center text-ink-soft">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Spot Ads</h1>
          <p className="mt-2">This account has no approved business yet.</p>
          <a href="/advertise" className="press mt-4 inline-flex h-12 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-bg">Advertise on Spot</a>
          <a href="/meet" className="press mt-2 flex h-11 items-center justify-center text-[14px] font-semibold text-ink-soft">Back to Friends</a>
        </div>
      </main>
    );

  const field = "w-full rounded-2xl border border-line-strong bg-bg-2 px-4 py-3 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-ember";

  return (
    <main className="min-h-dvh px-4 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="rise flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-2xl bg-ember/20 text-ember"><Megaphone size={18} /></span>
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-semibold leading-none text-ink">{data.business!.name}</h1>
          <p className="text-[13px] text-ink-soft">Spot Ads</p>
        </div>
      </header>

      <div className="rise mt-4 flex items-center justify-between rounded-3xl border border-line bg-surface p-4">
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 place-items-center rounded-xl bg-mint-soft text-mint"><Wallet size={18} /></span>
          <div>
            <p className="text-[13px] font-semibold text-ink-faint">Ad wallet</p>
            <p className="font-display text-xl font-semibold text-ink"><CountUp value={data.business!.walletBalanceCents} format={rupees} /></p>
          </div>
        </div>
        <p className="max-w-[40%] text-right text-[12px] text-ink-faint">Diners never pay. You are charged per click.</p>
      </div>

      {!open && (
        <button onClick={() => setOpen(true)} className="press mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-ember py-3.5 font-semibold text-bg">
          <Plus size={18} /> New ad
        </button>
      )}

      {open && (
        <div className="pop-in mt-4 space-y-3 rounded-3xl border border-line bg-surface p-4" style={{ boxShadow: "var(--shadow-pop)" }}>
          <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Headline (e.g. First class free)" aria-label="Headline" className={field} maxLength={80} />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="One line about the offer" aria-label="Offer" rows={2} className={`${field} resize-none`} maxLength={160} />
          <input value={ctaLabel} onChange={(e) => setCta(e.target.value)} placeholder="Button text" aria-label="Button text" className={field} maxLength={20} />
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link (optional), e.g. https://yoursite.in/offer" aria-label="Link" inputMode="url" className={field} />
          <p className="-mt-1.5 px-1 text-[12px] text-ink-faint">No link? The button opens your place on Maps.</p>
          <div>
            <p className="mb-2 text-[13px] font-semibold text-ink-faint">Who should see it</p>
            <div className="space-y-2" role="radiogroup" aria-label="Who should see it">
              {REACHES.map((r) => (
                <button key={r.id} type="button" role="radio" aria-checked={reach === r.id} onClick={() => setReach(r.id)}
                  className={`press w-full rounded-2xl border px-4 py-3 text-left transition-colors ${reach === r.id ? "border-mint bg-mint-soft" : "border-line-strong"}`}>
                  <span className={`block text-[14.5px] font-semibold ${reach === r.id ? "text-mint-deep" : "text-ink"}`}>{r.title}</span>
                  <span className="block text-[12.5px] text-ink-soft">{r.line}</span>
                </button>
              ))}
            </div>
            {reach === "nearby" && (
              data.business!.hasLocation ? (
                <div className="mt-3 flex gap-2" role="radiogroup" aria-label="How far">
                  {RADIUS_CHOICES.map((k) => (
                    <button key={k} type="button" role="radio" aria-checked={radiusKm === k} onClick={() => setRadius(k)}
                      className={`press min-h-10 flex-1 rounded-full border py-2 text-[13.5px] font-semibold ${radiusKm === k ? "border-mint bg-mint text-[#07130d]" : "border-line-strong text-ink-soft"}`}>
                      Within {k} km
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-[12.5px] font-semibold text-ember">Your business has no map location yet, so pick another option.</p>
              )
            )}
            {reach === "interest" && (
              <div className="mt-3">
                <p className="mb-2 text-[12.5px] text-ink-soft">Up to {MAX_AD_INTERESTS}, in {data.business!.city || "your city"}</p>
                <div className="flex flex-wrap gap-2">
                  {CATS.map((c) => {
                    const on = interests.includes(c.id);
                    return (
                      <button key={c.id} type="button" aria-pressed={on}
                        onClick={() => setInterests((cur) => (on ? cur.filter((x) => x !== c.id) : cur.length < MAX_AD_INTERESTS ? [...cur, c.id] : cur))}
                        className={`press min-h-10 rounded-full border px-3 py-1.5 text-[13px] font-semibold ${on ? "border-mint bg-mint text-[#07130d]" : "border-line-strong text-ink-soft"}`}>
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {reach === "everyone" && (
              <div className="mt-3 flex gap-2" role="radiogroup" aria-label="Where">
                {[{ v: false, l: `Only ${data.business!.city || "my city"}` }, { v: true, l: "All of India" }].map((o) => (
                  <button key={String(o.v)} type="button" role="radio" aria-checked={allIndia === o.v} onClick={() => setAllIndia(o.v)}
                    className={`press min-h-10 flex-1 rounded-full border py-2 text-[13.5px] font-semibold ${allIndia === o.v ? "border-mint bg-mint text-[#07130d]" : "border-line-strong text-ink-soft"}`}>
                    {o.l}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <label className="flex-1 text-[13px] font-semibold text-ink-faint">Per click (Rs)
              <input type="number" min={1} max={50} value={rate / 100} onChange={(e) => setRate(Number(e.target.value) * 100)} className={`${field} mt-1`} />
            </label>
            <label className="flex-1 text-[13px] font-semibold text-ink-faint">Budget (Rs)
              <input type="number" min={100} value={budget / 100} onChange={(e) => setBudget(Number(e.target.value) * 100)} className={`${field} mt-1`} />
            </label>
          </div>
          {problem && headline.trim() && <p role="alert" className="px-1 text-[12.5px] font-semibold text-rose">{problem}</p>}
          {data.business!.walletBalanceCents < rate && <p className="px-1 text-[12.5px] text-ink-soft">Your wallet is empty, so the ad can&apos;t run yet. Spot adds credit once payment is arranged with you, and someone from Spot calls the number on your application.</p>}
          <div className="flex gap-2">
            <button onClick={create} disabled={busy || !!problem} className="press flex min-h-[52px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-ember py-3 font-semibold text-bg disabled:opacity-40">
              {busy && <Loader2 size={16} className="animate-spin" />} Submit for review
            </button>
            <button onClick={() => setOpen(false)} className="press rounded-2xl border border-line-strong px-4 font-semibold text-ink-soft">Cancel</button>
          </div>
        </div>
      )}

      {note && <p role="status" className={`mt-3 rounded-2xl px-4 py-3 text-[13px] font-semibold ${note.ok ? "bg-mint-soft text-mint-deep" : "bg-rose-soft text-rose"}`}>{note.text}</p>}
      <h2 className="mb-2 mt-6 text-[13px] font-semibold text-ink-faint">Your ads</h2>
      <div className="stagger space-y-3">
        {(data.ads ?? []).length === 0 ? (
          <p className="rounded-2xl border border-line bg-surface p-6 text-center text-sm text-ink-soft">No ads yet. Create one to reach people nearby.</p>
        ) : (
          data.ads!.map((a) => (
            <div key={a.id} className="rounded-3xl border border-line bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 font-display text-[15px] font-semibold leading-snug text-ink">{a.headline}</p>
                <StatusChip status={a.status} />
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                <motion.div
                  className="h-full origin-left rounded-full bg-ember"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: a.budgetCents ? Math.min(1, a.spentCents / a.budgetCents) : 0 }}
                  transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
                />
              </div>
              <div className="mt-2 flex gap-4 text-[12px] text-ink-faint">
                <span className="tnum">{rupees(a.rateCents)}/click</span>
                <span><CountUp value={a.spentCents} format={rupees} /> / <span className="tnum">{rupees(a.budgetCents)}</span></span>
                <span><CountUp value={a.clicks} /> {a.clicks === 1 ? "click" : "clicks"}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
