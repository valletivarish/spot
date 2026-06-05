"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import useSWR from "swr";
import { ArrowLeft, Footprints, IndianRupee, Repeat, Wallet, TrendingUp, Plus, Users } from "lucide-react";
import { fetcher } from "@/lib/client";
import { rs } from "@/lib/marketing";
import { Skeleton } from "@/components/ui/Skeleton";

type Channel = { channel: string; label: string; walkIns: number; spentCents: number };
type Ledger = { id: string; kind: string; amountCents: number; balanceAfterCents: number; sourceChannel?: string; createdAt: string };
type Data = {
  kpis: { walkInsTotal: number; walkInsThisWeek: number; costPerWalkInCents: number; spentTotalCents: number; walletBalanceCents: number; repeatRatePct: number; distinctCustomers: number; optInListSize: number };
  byChannel: Channel[];
  ledger: Ledger[];
};

export default function Growth() {
  const { id } = useParams<{ id: string }>();
  const { data } = useSWR<Data>(`/api/businesses/${id}/growth`, fetcher);

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <Link href={`/business/${id}/marketing`} className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></Link>
        <h1 className="font-display text-lg font-extrabold text-ink">Growth</h1>
      </header>

      {!data ? (
        <div className="space-y-3 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
      ) : (
        <div className="space-y-5 px-4 pt-4">
          {/* KPI grid */}
          <div className="grid grid-cols-2 gap-3">
            <Kpi icon={<Footprints size={17} />} value={data.kpis.walkInsTotal.toLocaleString("en-IN")} label="Walk-ins so far" sub={`${data.kpis.walkInsThisWeek} this week`} />
            <Kpi icon={<IndianRupee size={17} />} value={`₹${Math.round(data.kpis.costPerWalkInCents / 100)}`} label="Cost per walk-in" sub={`${rs(data.kpis.spentTotalCents)} spent`} />
            <Kpi icon={<Repeat size={17} />} value={`${data.kpis.repeatRatePct}%`} label="Repeat rate" sub={`${data.kpis.distinctCustomers} customers`} />
            <Kpi icon={<Wallet size={17} />} value={rs(data.kpis.walletBalanceCents)} label="Wallet balance" sub={`${data.kpis.optInListSize} regulars`} />
          </div>

          {/* By channel */}
          <section>
            <h2 className="mb-2 font-display text-base font-bold text-ink">Where your walk-ins came from</h2>
            {data.byChannel.length === 0 ? (
              <EmptyCard icon={<TrendingUp size={24} />} title="No walk-ins yet" hint="Launch a campaign and confirm codes at the counter to see which channel pays back." />
            ) : (
              <div className="space-y-2.5 rounded-2xl border border-line bg-surface p-4">
                {(() => { const max = Math.max(...data.byChannel.map((c) => c.walkIns), 1); return data.byChannel.map((c) => (
                  <div key={c.channel}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-semibold text-ink">{c.label}</span>
                      <span className="text-ink-soft"><b className="text-ink">{c.walkIns}</b> walk-ins · {rs(c.spentCents)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-coral" style={{ width: `${Math.max(6, Math.round((c.walkIns / max) * 100))}%` }} />
                    </div>
                  </div>
                )); })()}
              </div>
            )}
          </section>

          {/* Wallet ledger */}
          <section>
            <h2 className="mb-2 font-display text-base font-bold text-ink">Wallet ledger</h2>
            {data.ledger.length === 0 ? (
              <EmptyCard icon={<Wallet size={24} />} title="No transactions yet" hint="Top-ups and per-walk-in charges will show here." />
            ) : (
              <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {data.ledger.map((t) => {
                  const credit = t.amountCents > 0;
                  return (
                    <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                      <span className={`grid size-9 shrink-0 place-items-center rounded-full ${credit ? "bg-green-soft text-green-ink" : "bg-coral-soft text-coral-ink"}`}>
                        {credit ? <Plus size={16} /> : <Footprints size={16} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink">{credit ? "Wallet top-up" : `Walk-in${t.sourceChannel ? ` · ${chLabel(t.sourceChannel)}` : ""}`}</p>
                        <p className="text-xs text-ink-faint">{fmtDate(t.createdAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-bold tabular-nums ${credit ? "text-green-ink" : "text-ink"}`}>{credit ? "+" : "−"}{rs(Math.abs(t.amountCents))}</p>
                        <p className="text-[11px] text-ink-faint">bal {rs(t.balanceAfterCents)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <p className="pt-1 text-center text-xs text-ink-faint">You are charged only when a customer walks in with a code.</p>
        </div>
      )}
    </div>
  );
}

const CH: Record<string, string> = { whatsapp: "WhatsApp", gbp: "Google", instagram: "Instagram", facebook: "Facebook", influencer: "Influencer", festival: "Festival", spot: "Spot feed", counter: "At counter" };
const chLabel = (c: string) => CH[c] ?? c;
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function Kpi({ icon, value, label, sub }: { icon: React.ReactNode; value: string; label: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <span className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink-soft">{icon}</span>
      <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-ink">{value}</p>
      <p className="text-xs text-ink-soft">{label}</p>
      <p className="mt-0.5 text-[11px] text-ink-faint">{sub}</p>
    </div>
  );
}

function EmptyCard({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong p-6 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-full bg-surface-2 text-ink-faint">{icon}</span>
      <p className="mt-2 text-sm font-semibold text-ink">{title}</p>
      <p className="mt-0.5 text-xs text-ink-soft">{hint}</p>
    </div>
  );
}
