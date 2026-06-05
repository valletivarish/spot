"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import {
  ArrowLeft, ChevronRight, Footprints, IndianRupee, Wallet, Megaphone, TrendingUp,
  Loader2, Clock, TriangleAlert, Ban, ScanLine,
} from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { useFlag } from "@/components/app/AppContext";
import { rs } from "@/lib/marketing";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

type Data = {
  business: { id: string; name: string; foodType: string; neighborhood: string; status: string; rejectionReason?: string };
  kpis: { walkInsThisWeek: number; costPerWalkInCents: number; walletBalanceCents: number };
};

export default function MarketingCockpit() {
  const { id } = useParams<{ id: string }>();
  const adsOn = useFlag("ads.enabled");
  const { data, mutate } = useSWR<Data>(`/api/businesses/${id}/marketing`, fetcher);

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <Link href={`/business/${id}`} className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></Link>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">Spot for Business</p>
          <h1 className="line-clamp-1 font-display text-lg font-extrabold text-ink">{data?.business.name ?? "…"}</h1>
        </div>
      </header>

      {!data ? (
        <div className="space-y-3 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
      ) : (
        <div className="space-y-5 px-4 pt-4">
          {data.business.status !== "approved" && <StatusBanner id={id} status={data.business.status} reason={data.business.rejectionReason} />}

          {/* The daily owner action: confirm a customer's code at the counter. */}
          <RedeemCard id={id} approved={data.business.status === "approved"} onDone={() => mutate()} />

          {/* Two numbers that matter */}
          <div className="grid grid-cols-2 gap-3">
            <Kpi icon={<Footprints size={18} />} value={data.kpis.walkInsThisWeek} label="Walk-ins this week" />
            <Kpi icon={<IndianRupee size={18} />} value={data.kpis.costPerWalkInCents ? Math.round(data.kpis.costPerWalkInCents / 100) : 0} prefix="₹" label="Cost per walk-in" />
          </div>

          {/* Wallet */}
          <WalletCard id={id} balanceCents={data.kpis.walletBalanceCents} onDone={() => mutate()} />

          {/* Tools (only what's live) */}
          <section>
            <h2 className="mb-2 font-display text-base font-bold text-ink">Your tools</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <Tool href={`/business/${id}/marketing/campaigns`} icon={Megaphone} label="Campaigns" sub="Offers across channels" tint="bg-coral-soft text-coral-ink" />
              <Tool href={`/business/${id}/marketing/growth`} icon={TrendingUp} label="Growth" sub="Walk-ins & wallet" tint="bg-green-soft text-green-ink" />
              {adsOn && <Tool href={`/business/${id}/marketing/ads`} icon={Megaphone} label="Ads" sub="Geo-targeted, pay per tap" tint="bg-dusk-soft text-dusk" />}
            </div>
            <p className="mt-2 text-center text-xs text-ink-faint">More tools (WhatsApp, reviews, Google) are on the way.</p>
          </section>

          <p className="pt-1 text-center text-xs text-ink-faint">Diners never pay. You spend only when a customer walks in.</p>
        </div>
      )}
    </div>
  );
}

function StatusBanner({ id, status, reason }: { id: string; status: string; reason?: string }) {
  const rejected = status === "rejected", suspended = status === "suspended";
  return (
    <Link href={`/for-business/status/${id}`}
      className={cn("flex items-center gap-3 rounded-2xl border p-3.5", rejected ? "border-coral/30 bg-coral-soft/50" : suspended ? "border-line bg-surface-2" : "border-amber/30 bg-amber-soft")}>
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl text-white", rejected ? "bg-coral" : suspended ? "bg-ink" : "bg-amber")}>
        {rejected ? <TriangleAlert size={17} /> : suspended ? <Ban size={17} /> : <Clock size={17} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-ink">{rejected ? "Changes needed before you go live" : suspended ? "Your business is paused" : "Your business is under review"}</p>
        <p className="text-xs text-ink-soft">{rejected ? (reason ?? "Tap to update and resubmit.") : suspended ? "Contact the Spot team to restore it." : "Set things up now. Campaigns go live once approved."}</p>
      </div>
      <ChevronRight size={18} className="shrink-0 text-ink-faint" />
    </Link>
  );
}

function RedeemCard({ id, approved, onDone }: { id: string; approved: boolean; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function confirm() {
    const c = code.trim().toUpperCase();
    if (!c || busy) return;
    setBusy(true); setMsg(null);
    try {
      const r = await apiPost<{ offerTitle: string; charged: number }>(`/api/businesses/${id}/redeem`, { code: c });
      setMsg({ ok: true, text: `Confirmed "${r.offerTitle}". Charged ₹${r.charged}.` });
      setCode(""); onDone();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="flex items-center gap-1.5 font-display font-bold text-ink"><ScanLine size={16} className="text-coral" /> Redeem a code</p>
      <p className="mt-0.5 text-xs text-ink-soft">Customer at your counter? Type their code to confirm the walk-in.</p>
      <div className="mt-2 flex gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="6-digit code" disabled={!approved}
          className="flex-1 rounded-xl border border-line-strong bg-surface px-3 py-2.5 font-mono text-lg tracking-widest text-ink outline-none focus:border-coral disabled:opacity-50" />
        <Button disabled={!approved || !code.trim() || busy} onClick={confirm}>{busy ? <Loader2 className="animate-spin" size={16} /> : "Confirm"}</Button>
      </div>
      {!approved && <p className="mt-2 text-xs text-ink-faint">Available once your business is approved.</p>}
      {msg && <p className={cn("mt-2 text-sm font-semibold", msg.ok ? "text-green-ink" : "text-coral-ink")}>{msg.text}</p>}
    </div>
  );
}

function WalletCard({ id, balanceCents, onDone }: { id: string; balanceCents: number; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  async function topUp(rupees: number) {
    setBusy(true);
    try { await apiPost(`/api/businesses/${id}/wallet`, { amountCents: rupees * 100 }); onDone(); } finally { setBusy(false); }
  }
  return (
    <div className="rounded-2xl border border-coral/30 bg-coral-soft/50 p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-coral-ink"><Wallet size={13} /> Wallet</p>
          <p className="mt-0.5 font-display text-2xl font-extrabold text-ink">{rs(balanceCents)}</p>
        </div>
        <Button size="sm" disabled={busy} onClick={() => topUp(500)}>{busy ? <Loader2 className="animate-spin" size={14} /> : "+ Add ₹500"}</Button>
      </div>
      <div className="mt-2 flex gap-2">
        {[1000, 2000].map((a) => (
          <button key={a} disabled={busy} onClick={() => topUp(a)} className="flex-1 rounded-xl border border-line-strong py-1.5 text-xs font-bold text-ink-soft hover:border-coral disabled:opacity-50">+ ₹{a.toLocaleString("en-IN")}</button>
        ))}
      </div>
    </div>
  );
}

function Kpi({ icon, value, label, prefix = "" }: { icon: React.ReactNode; value: number; label: string; prefix?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <span className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink-soft">{icon}</span>
      <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-ink">{prefix}{value.toLocaleString("en-IN")}</p>
      <p className="text-xs text-ink-soft">{label}</p>
    </div>
  );
}

function Tool({ href, icon: Icon, label, sub, tint }: { href: string; icon: React.ComponentType<{ size?: number }>; label: string; sub: string; tint: string }) {
  return (
    <Link href={href} className="flex flex-col gap-1.5 rounded-2xl border border-line bg-surface p-3.5 shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow-md)]">
      <span className={`grid size-9 place-items-center rounded-xl ${tint}`}><Icon size={18} /></span>
      <span className="font-display text-sm font-bold leading-none text-ink">{label}</span>
      <span className="text-[11px] leading-tight text-ink-faint">{sub}</span>
    </Link>
  );
}
