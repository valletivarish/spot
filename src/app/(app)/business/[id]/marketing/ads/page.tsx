"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { ArrowLeft, Megaphone, Loader2, Rss, GalleryHorizontalEnd, Sparkles } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

type Ad = { id: string; headline: string; status: string; placements: string[]; pricing: string; rate: number; budget: number; spent: number; impressions: number; clicks: number; ctr: number; rejectionReason?: string };
const PLACEMENTS = [
  { id: "feed", label: "Feed card", icon: Rss, hint: "In the home feed" },
  { id: "banner", label: "Top banner", icon: GalleryHorizontalEnd, hint: "Rotating banner" },
  { id: "moment", label: "Moment", icon: Sparkles, hint: "Offer-claimed screen" },
];
const CTAS = ["Visit", "Claim offer", "Call", "WhatsApp"];

export default function AdsManager() {
  const { id } = useParams<{ id: string }>();
  const { data, mutate } = useSWR<{ ads: Ad[] }>(`/api/businesses/${id}/ads`, fetcher);
  const ads = data?.ads ?? [];

  const [headline, setHeadline] = useState("");
  const [body, setBody] = useState("");
  const [cta, setCta] = useState("Visit");
  const [placements, setPlacements] = useState<string[]>(["feed"]);
  const [rate, setRate] = useState(5);
  const [budget, setBudget] = useState(500);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggle = (p: string) => setPlacements((xs) => (xs.includes(p) ? xs.filter((x) => x !== p) : [...xs, p]));

  async function create() {
    if (!headline.trim()) { setErr("Add a headline"); return; }
    if (!placements.length) { setErr("Pick at least one placement"); return; }
    setBusy(true); setErr(null);
    try {
      await apiPost(`/api/businesses/${id}/ads`, { headline, body, ctaLabel: cta, placements, pricing: "cpc", rateRupees: rate, budgetRupees: budget });
      setHeadline(""); setBody(""); await mutate();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <Link href={`/business/${id}/marketing`} className="press grid size-9 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></Link>
        <h1 className="flex items-center gap-1.5 font-display text-lg font-extrabold text-ink"><Megaphone size={18} className="text-coral" /> Ads</h1>
      </header>

      <div className="space-y-5 px-4 pt-4">
        <section className="rounded-2xl border border-line bg-surface p-4">
          <h2 className="font-display text-base font-bold text-ink">New ad</h2>
          <p className="mb-3 text-xs text-ink-soft">Geo-targeted to your area. You only pay when someone taps it.</p>

          <label className="text-sm font-bold text-ink">Headline</label>
          <input value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={80} placeholder="e.g. Fresh filter coffee, 200m away"
            className="mt-1.5 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold text-ink outline-none focus:border-coral" />

          <label className="mt-3 block text-sm font-bold text-ink">One line</label>
          <input value={body} onChange={(e) => setBody(e.target.value)} maxLength={160} placeholder="A short supporting line (optional)"
            className="mt-1.5 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral" />

          <label className="mt-3 block text-sm font-bold text-ink">Where it shows</label>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {PLACEMENTS.map((p) => {
              const on = placements.includes(p.id); const Icon = p.icon;
              return (
                <button key={p.id} onClick={() => toggle(p.id)} title={p.hint}
                  className={cn("press flex flex-col items-center gap-1 rounded-2xl border px-2 py-3 text-center", on ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
                  <Icon size={18} /><span className="text-[11px] font-bold">{p.label}</span>
                </button>
              );
            })}
          </div>

          <label className="mt-3 block text-sm font-bold text-ink">Button</label>
          <div className="no-scrollbar mt-1.5 flex gap-2 overflow-x-auto">
            {CTAS.map((c) => (
              <button key={c} onClick={() => setCta(c)}
                className={cn("press shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold", cta === c ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>{c}</button>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <Stepper label="Pay / tap" prefix="₹" value={rate} onDec={() => setRate((v) => Math.max(2, v - 1))} onInc={() => setRate((v) => v + 1)} />
            <Stepper label="Budget" prefix="₹" value={budget} onDec={() => setBudget((v) => Math.max(100, v - 100))} onInc={() => setBudget((v) => v + 100)} />
          </div>

          <p className="mt-3 rounded-xl bg-surface-2 p-3 text-xs text-ink-soft">Charged ₹{rate} per tap. Up to ~{Math.floor(budget / rate)} taps for ₹{budget.toLocaleString("en-IN")}. Reviewed before it goes live.</p>
          {err && <p className="mt-2 text-sm font-semibold text-coral-ink">{err}</p>}
          <Button block size="lg" className="mt-3" disabled={busy} onClick={create}>{busy ? <Loader2 className="animate-spin" size={20} /> : "Submit ad for review"}</Button>
        </section>

        <section>
          <h2 className="mb-2 font-display text-base font-bold text-ink">Your ads</h2>
          {!data ? <div className="space-y-2">{[0, 1].map((i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
            : ads.length ? (
              <div className="space-y-2">
                {ads.map((a) => (
                  <div key={a.id} className="rounded-2xl border border-line bg-surface p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="line-clamp-1 font-display font-bold text-ink">{a.headline}</p>
                      <Tag tone={a.status === "active" ? "green" : a.status === "rejected" ? "coral" : "amber"}>{a.status}</Tag>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                      <span><b className="text-ink tnum">{a.impressions}</b> views</span>
                      <span><b className="text-ink tnum">{a.clicks}</b> taps</span>
                      <span>{a.ctr}% CTR</span>
                      <span>₹{a.rate}/tap</span>
                      <span className="tnum">₹{a.spent} / ₹{a.budget}</span>
                    </div>
                    {a.status === "rejected" && a.rejectionReason && <p className="mt-1.5 text-xs font-semibold text-coral-ink">{a.rejectionReason}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-line-strong p-5 text-center">
                <p className="text-sm font-semibold text-ink">No ads yet</p>
                <p className="mt-0.5 text-xs text-ink-soft">Create one above to reach nearby people.</p>
              </div>
            )}
        </section>
      </div>
    </div>
  );
}

function Stepper({ label, value, onDec, onInc, prefix = "" }: { label: string; value: number; onDec: () => void; onInc: () => void; prefix?: string }) {
  return (
    <div>
      <label className="text-xs font-bold text-ink-soft">{label}</label>
      <div className="mt-1 flex items-center justify-between rounded-2xl border border-line-strong px-2.5 py-2">
        <button onClick={onDec} className="press text-ink-soft">-</button>
        <span className="font-display text-base font-extrabold tabular-nums text-ink">{prefix}{value}</span>
        <button onClick={onInc} className="press text-coral">+</button>
      </div>
    </div>
  );
}
