"use client";

import { useEffect, useState, useCallback } from "react";
import { Loader2, ShieldCheck, Check, X, Pause, Play } from "lucide-react";

type Ad = {
  id: string;
  headline: string;
  body: string;
  status: string;
  rateCents: number;
  budgetCents: number;
  spentCents: number;
  clicks: number;
  city: string;
  neighborhood: string;
  business: string;
};

const STATUS_TONE: Record<string, string> = {
  pending: "bg-ember/20 text-ember",
  active: "bg-mint-soft text-mint",
  paused: "bg-surface-2 text-ink-soft",
  rejected: "bg-rose-soft text-rose",
  ended: "bg-surface-2 text-ink-faint",
};

const rupees = (c: number) => `Rs ${(c / 100).toLocaleString("en-IN")}`;

export default function FounderAds() {
  const [ads, setAds] = useState<Ad[] | null>(null);
  const [forbidden, setForbidden] = useState(false);

  const load = useCallback(() => {
    fetch("/api/founder/ads")
      .then((r) => (r.status === 403 ? Promise.reject("forbidden") : r.json()))
      .then((d) => setAds(d.ads ?? []))
      .catch(() => setForbidden(true));
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(adId: string, action: string) {
    setAds((cur) => cur?.map((a) => (a.id === adId ? { ...a, status: action === "approve" ? "active" : action === "reject" ? "rejected" : action === "pause" ? "paused" : "active" } : a)) ?? cur);
    await fetch("/api/founder/ads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ adId, action }) }).catch(() => {});
  }

  if (forbidden) {
    return <div className="grid h-dvh place-items-center px-8 text-center text-ink-soft">Founder access only.</div>;
  }
  if (!ads) {
    return <div className="grid h-dvh place-items-center"><Loader2 className="animate-spin text-ember" /></div>;
  }

  const pending = ads.filter((a) => a.status === "pending");
  const rest = ads.filter((a) => a.status !== "pending");

  return (
    <div className="min-h-dvh px-4 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-2xl bg-ember/20 text-ember"><ShieldCheck size={18} /></span>
        <div>
          <h1 className="font-display text-2xl font-semibold leading-none text-ink">Ad review</h1>
          <p className="text-[13px] text-ink-soft">Approve what your community sees.</p>
        </div>
      </header>

      {pending.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-ember">Pending ({pending.length})</h2>
          <div className="space-y-3">
            {pending.map((a) => (
              <AdRow key={a.id} ad={a}>
                <button onClick={() => act(a.id, "approve")} className="press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-mint py-2.5 text-[13px] font-bold text-white"><Check size={15} /> Approve</button>
                <button onClick={() => act(a.id, "reject")} className="press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line-strong py-2.5 text-[13px] font-bold text-ink-soft"><X size={15} /> Reject</button>
              </AdRow>
            ))}
          </div>
        </section>
      )}

      <section className="mt-6">
        <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-ink-faint">All ads</h2>
        <div className="space-y-3">
          {rest.map((a) => (
            <AdRow key={a.id} ad={a}>
              {a.status === "active" ? (
                <button onClick={() => act(a.id, "pause")} className="press flex items-center gap-1.5 rounded-xl border border-line-strong px-3 py-2 text-[12px] font-bold text-ink-soft"><Pause size={14} /> Pause</button>
              ) : a.status === "paused" ? (
                <button onClick={() => act(a.id, "resume")} className="press flex items-center gap-1.5 rounded-xl bg-mint px-3 py-2 text-[12px] font-bold text-white"><Play size={14} /> Resume</button>
              ) : null}
            </AdRow>
          ))}
        </div>
      </section>
    </div>
  );
}

function AdRow({ ad, children }: { ad: Ad; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-line bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-[15px] font-semibold text-ink">{ad.headline}</p>
          <p className="mt-0.5 text-[12px] text-ink-soft">{ad.business} · {ad.city}{ad.neighborhood ? `, ${ad.neighborhood}` : ""}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${STATUS_TONE[ad.status] ?? "bg-surface-2 text-ink-soft"}`}>{ad.status}</span>
      </div>
      <p className="mt-1.5 text-[13px] text-ink-soft">{ad.body}</p>
      <div className="mt-2 flex gap-4 text-[12px] text-ink-faint">
        <span className="tnum">{rupees(ad.rateCents)}/click</span>
        <span className="tnum">{rupees(ad.spentCents)} / {rupees(ad.budgetCents)} spent</span>
        <span className="tnum">{ad.clicks} clicks</span>
      </div>
      <div className="mt-3 flex gap-2">{children}</div>
    </div>
  );
}
