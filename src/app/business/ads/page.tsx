"use client";

import { useEffect, useState, useCallback } from "react";
import { animate, motion, AnimatePresence, useReducedMotion, useMotionValue, useTransform } from "framer-motion";
import { Loader2, Megaphone, Wallet, Plus } from "lucide-react";
import { Skeleton, CardSkeleton } from "@/components/Skeleton";

type Ad = { id: string; headline: string; status: string; rateCents: number; budgetCents: number; spentCents: number; clicks: number };
type Data = { hasBusiness: boolean; business?: { name: string; walletBalanceCents: number; city: string; neighborhood: string }; ads?: Ad[] };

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
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${TONE[status] ?? "bg-surface-2 text-ink-soft"}`}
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
  const [targetCity, setTargetCity] = useState(true);
  const [rate, setRate] = useState(500);
  const [budget, setBudget] = useState(200000);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(() => {
    fetch("/api/business/ads").then((r) => r.json()).then(setData).catch(() => setData({ hasBusiness: false }));
  }, []);
  useEffect(() => { load(); }, [load]);

  const problem =
    !headline.trim() ? "Add a headline"
    : !(rate >= 100 && rate <= 5000) ? "Per click must be Rs 1 to Rs 50"
    : !(budget >= 10000 && budget <= 10000000) ? "Budget must be Rs 100 to Rs 1,00,000"
    : link.trim() && !/^https:\/\/\S+\.\S+$/.test(link.trim()) ? "Link must start with https://"
    : "";

  async function create() {
    if (problem) return;
    setBusy(true);
    setNote(null);
    try {
      const r = await fetch("/api/business/ads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ headline, body, ctaLabel, ctaHref: link.trim(), targetCity, rateCents: rate, budgetCents: budget }),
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

  if (!data) {
    return (
      <div role="status" aria-label="Loading" className="min-h-dvh px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <Skeleton className="size-9 rounded-2xl" />
          <div className="space-y-1.5"><Skeleton className="h-6 w-40" /><Skeleton className="h-3 w-16" /></div>
        </div>
        <Skeleton className="mt-4 h-[78px] w-full rounded-3xl" />
        <Skeleton className="mt-4 h-[52px] w-full rounded-2xl" />
        <Skeleton className="mb-2 mt-6 h-3 w-20" />
        <div className="space-y-3"><CardSkeleton /><CardSkeleton /></div>
      </div>
    );
  }
  if (!data.hasBusiness) return <div className="grid h-dvh place-items-center px-8 text-center text-ink-soft">This account does not own a business yet.</div>;

  const field = "w-full rounded-2xl border border-line-strong bg-bg-2 px-4 py-3 text-[15px] text-ink outline-none placeholder:text-ink-faint focus:border-ember";

  return (
    <div className="min-h-dvh px-4 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))]">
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
        <p className="max-w-[40%] text-right text-[11px] text-ink-faint">Diners never pay. You are charged per click.</p>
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
          <button onClick={() => setTargetCity((v) => !v)} className={`press flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-[14px] font-semibold transition-colors duration-200 ${targetCity ? "border-mint bg-mint-soft text-mint" : "border-line-strong text-ink-soft"}`}>
            Only show in {data.business!.neighborhood || data.business!.city || "my area"}
            <span className={`grid h-6 w-10 rounded-full p-0.5 transition-colors duration-200 ${targetCity ? "bg-mint" : "bg-surface-2"}`}><span className={`size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[var(--ease-out)] ${targetCity ? "translate-x-4" : ""}`} /></span>
          </button>
          <div className="flex gap-3">
            <label className="flex-1 text-[13px] font-semibold text-ink-faint">Per click (Rs)
              <input type="number" min={1} max={50} value={rate / 100} onChange={(e) => setRate(Number(e.target.value) * 100)} className={`${field} mt-1`} />
            </label>
            <label className="flex-1 text-[13px] font-semibold text-ink-faint">Budget (Rs)
              <input type="number" min={100} value={budget / 100} onChange={(e) => setBudget(Number(e.target.value) * 100)} className={`${field} mt-1`} />
            </label>
          </div>
          {problem && headline.trim() && <p role="alert" className="px-1 text-[12.5px] font-semibold text-rose">{problem}</p>}
          {data.business!.walletBalanceCents < rate && <p className="px-1 text-[12.5px] text-ink-soft">Your wallet is empty, so the ad can&apos;t run until you top it up.</p>}
          <div className="flex gap-2">
            <button onClick={create} disabled={busy || !!problem} className="press flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-ember py-3 font-semibold text-bg disabled:opacity-40">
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
    </div>
  );
}
