"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Check } from "lucide-react";
import { apiPost } from "@/lib/client";
import { templateByKey, fillCaption, OFFER_MECHANICS, CHANNELS, type ChannelId, type OfferMechanic } from "@/lib/marketing";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function NewCampaignPage() {
  return <Suspense fallback={null}><Wizard /></Suspense>;
}

function Wizard() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const sp = useSearchParams();
  const tpl = templateByKey(sp.get("template") ?? "launch");

  // Offer text is always the owner's own words - we never pre-fill a fake deal.
  const [title, setTitle] = useState("");
  const [deal, setDeal] = useState("");
  const [mechanic, setMechanic] = useState<OfferMechanic>(tpl?.defaultMechanic ?? "free_addon");
  const [perWalkIn, setPerWalkIn] = useState(tpl?.perWalkInRupees ?? 20);
  const [cap, setCap] = useState(100);
  const [days, setDays] = useState(14);
  const [channels, setChannels] = useState<ChannelId[]>(tpl?.defaultChannels ?? ["spot_feed"]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggleChannel = (c: ChannelId) => setChannels((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]));
  const caption = fillCaption(tpl?.captionEn ?? "{offer}", { offer: title, area: "your area" });

  async function publish() {
    if (!title.trim() || !deal.trim()) { setErr("Add an offer title and the deal"); return; }
    if (!channels.length) { setErr("Pick at least one channel"); return; }
    setBusy(true); setErr(null);
    try {
      await apiPost(`/api/businesses/${id}/campaigns`, {
        templateKey: tpl?.key, title, deal, mechanic, perRedemptionRupees: perWalkIn, redemptionCap: cap, validDays: days, channels,
      });
      router.push(`/business/${id}/marketing/campaigns`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <Link href={`/business/${id}/marketing/campaigns`} className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></Link>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">New campaign</p>
          <h1 className="line-clamp-1 font-display text-lg font-extrabold text-ink">{tpl?.label ?? "Campaign"}</h1>
        </div>
      </header>

      <div className="space-y-5 px-4 pt-4">
        <div>
          <label className="text-sm font-bold text-ink">Your offer</label>
          <p className="text-xs text-ink-soft">In your own words. Only you know your menu and pricing.</p>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Free filter coffee with any breakfast"
            className="mt-1.5 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold text-ink outline-none focus:border-coral" />
          {tpl?.examples?.length ? (
            <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
              <span className="shrink-0 self-center text-[11px] font-bold uppercase tracking-wide text-ink-faint">Ideas</span>
              {tpl.examples.map((ex) => (
                <button key={ex} type="button" onClick={() => setTitle(ex)}
                  className="shrink-0 rounded-full border border-line-strong px-3 py-1 text-xs font-semibold text-ink-soft hover:border-coral hover:text-coral">{ex}</button>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <label className="text-sm font-bold text-ink">Details / fine print</label>
          <textarea value={deal} onChange={(e) => setDeal(e.target.value)} rows={2} placeholder="e.g. Valid for new customers, weekdays before 11am, show your code at the counter."
            className="mt-1.5 w-full resize-none rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral" />
        </div>

        <div>
          <label className="text-sm font-bold text-ink">Offer type</label>
          <p className="text-xs text-ink-soft">Non-discount offers protect your margin.</p>
          <div className="no-scrollbar mt-1.5 flex gap-2 overflow-x-auto">
            {OFFER_MECHANICS.map((m) => (
              <button key={m.id} onClick={() => setMechanic(m.id)} title={m.hint}
                className={cn("shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold", mechanic === m.id ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-sm font-bold text-ink">Promote on</label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {CHANNELS.map((c) => {
              const on = channels.includes(c.id);
              return (
                <button key={c.id} onClick={() => toggleChannel(c.id)}
                  className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold", on ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
                  {on && <Check size={14} />} {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Step label="Pay/walk-in" value={perWalkIn} onDec={() => setPerWalkIn((v) => Math.max(5, v - 5))} onInc={() => setPerWalkIn((v) => v + 5)} prefix="₹" />
          <Step label="Cap" value={cap} onDec={() => setCap((v) => Math.max(10, v - 10))} onInc={() => setCap((v) => v + 10)} />
          <Step label="Days" value={days} onDec={() => setDays((v) => Math.max(1, v - 1))} onInc={() => setDays((v) => v + 1)} />
        </div>

        <div className="rounded-2xl border border-line bg-surface-2 p-3">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-faint">Preview</p>
          <p className="mt-1 text-sm text-ink">{caption}</p>
          <p className="mt-2 text-xs text-ink-soft">Charged {`₹${perWalkIn}`} only per walk-in. Max spend this run {`₹${(perWalkIn * cap).toLocaleString("en-IN")}`}.</p>
        </div>

        {err && <p className="text-sm font-semibold text-coral-ink">{err}</p>}
        <Button block size="lg" disabled={busy} onClick={publish}>{busy ? <Loader2 className="animate-spin" size={20} /> : "Go live"}</Button>
      </div>
    </div>
  );
}

function Step({ label, value, onDec, onInc, prefix = "" }: { label: string; value: number; onDec: () => void; onInc: () => void; prefix?: string }) {
  return (
    <div>
      <label className="text-xs font-bold text-ink-soft">{label}</label>
      <div className="mt-1 flex items-center justify-between rounded-2xl border border-line-strong px-2.5 py-2">
        <button onClick={onDec} className="text-ink-soft">-</button>
        <span className="font-display text-base font-extrabold tabular-nums text-ink">{prefix}{value}</span>
        <button onClick={onInc} className="text-coral">+</button>
      </div>
    </div>
  );
}
