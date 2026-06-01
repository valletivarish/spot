"use client";

import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { useState } from "react";
import { ArrowLeft, BadgeCheck, Megaphone, TrendingUp, Loader2, Check, Eye, MousePointerClick, Users, CreditCard, MapPin } from "lucide-react";
import { fetcher, apiPost, apiSend } from "@/lib/client";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { CategoryCover } from "@/components/ui/CategoryCover";
import { Tag } from "@/components/ui/Tag";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);
type Biz = { id: string; name: string; category: string; neighborhood: string; verified: boolean; subscriptionTier?: string; claimed: boolean; canClaim: boolean; isOwner: boolean };

const PLANS = [
  { id: "free", name: "Free", price: 0, perks: ["Basic listing", "Shows in Local search"] },
  { id: "pro", name: "Pro", price: 999, perks: ["Promoted in Local & Spots", "“Pro partner” badge", "Reach locals within 3 km", "Visitor analytics"] },
  { id: "premium", name: "Premium", price: 2999, perks: ["Everything in Pro", "Sponsor Spots & tournaments", "Priority placement", "Full analytics + coupons"] },
] as const;

// deterministic demo metrics from the id so they stay stable across reloads
function demoStats(id: string) {
  let n = 0;
  for (let i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) >>> 0;
  return { views: 220 + (n % 760), taps: 18 + (n % 140), follows: 4 + (n % 40) };
}

export default function BusinessProfile() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, mutate } = useSWR<{ business: Biz; relatedCount: number }>(`/api/businesses/${id}`, fetcher);
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const b = data?.business;

  async function claim() {
    setBusy(true);
    try { await apiPost(`/api/businesses/${id}`); await mutate(); } finally { setBusy(false); }
  }

  async function choosePlan(planId: string) {
    if (paying) return;
    setMsg(null);
    setPaying(planId);
    // simulated payment gateway (sandbox — going live is a credential swap + flag flip)
    await new Promise((r) => setTimeout(r, 900));
    try {
      await apiSend(`/api/businesses/${id}`, "PATCH", { subscriptionTier: planId });
      await mutate();
      const p = PLANS.find((x) => x.id === planId)!;
      setMsg(p.price ? `Payment simulated — ${p.name} active. You'll be billed ₹${p.price.toLocaleString("en-IN")}/mo.` : "Switched to the Free plan.");
    } catch {
      setMsg("Couldn't update the plan.");
    } finally {
      setPaying(null);
    }
  }

  if (!b) return <div className="p-4"><Skeleton className="h-40 w-full" /><Skeleton className="mt-3 h-6 w-1/2" /></div>;
  const c = catOf(b.category);
  const tier = b.subscriptionTier ?? "free";
  const plan = PLANS.find((p) => p.id === tier) ?? PLANS[0];
  const stats = demoStats(b.id);

  return (
    <div className="pb-28">
      <div className="relative">
        <CategoryCover color={c?.color ?? "#FF5A3C"} id={b.category} className="h-40 w-full" rounded="rounded-none" />
        <button onClick={() => router.back()} className="absolute left-3 top-3 grid size-10 place-items-center rounded-full bg-paper text-ink"><ArrowLeft size={20} /></button>
      </div>

      <div className="px-4 pt-4">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl font-extrabold text-ink">{b.name}</h1>
          {b.verified && <BadgeCheck className="text-coral" />}
        </div>
        <p className="mt-1 text-ink-soft">{b.neighborhood} · {c?.label}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {tier !== "free" && <Tag tone="amber">{tier} partner</Tag>}
          {(tier === "pro" || tier === "premium") && <Tag tone="coral">Promoted</Tag>}
          <Tag tone="green">{data.relatedCount} nearby activities</Tag>
        </div>

        {/* CUSTOMER VIEW — clean info, no business jargon */}
        {!b.isOwner && (
          <div className="mt-5 space-y-3">
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="font-display font-bold text-ink">About</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                {tier !== "free"
                  ? `A ${plan.name} partner on Spot — popular with people around ${b.neighborhood}.`
                  : `${c?.label ?? "Local"} spot in ${b.neighborhood}.`}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-ink"><MapPin size={14} className="text-coral" /> {b.neighborhood}</p>
              <p className="mt-1 text-sm text-ink-soft">{data.relatedCount} Spot {data.relatedCount === 1 ? "plan happening" : "plans happening"} near here.</p>
            </div>
            {/* Owner entry — subtle, not shouted at customers */}
            {b.canClaim ? (
              <button onClick={claim} disabled={busy}
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line-strong px-4 py-3 text-sm font-semibold text-ink-soft transition-colors hover:border-coral">
                {busy ? <Loader2 className="animate-spin" size={16} /> : <>Own this business? <span className="text-coral">Claim &amp; promote it</span></>}
              </button>
            ) : (
              <p className="text-center text-xs text-ink-faint">Verified business on Spot</p>
            )}
          </div>
        )}

        {b.isOwner && (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-coral/30 bg-coral-soft/50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-coral-ink">Your listing</p>
              <p className="mt-0.5 font-display text-lg font-extrabold text-ink">
                {plan.name} plan{plan.price ? ` · ₹${plan.price.toLocaleString("en-IN")}/mo` : " · free"}
              </p>
              {plan.price > 0 && (
                <p className="flex items-center gap-1 text-xs text-ink-soft"><CreditCard size={12} /> Active · next charge in 30 days (simulated)</p>
              )}
            </div>

            <div>
              <h2 className="mb-2 font-display text-base font-bold text-ink">This month <span className="text-xs font-normal text-ink-faint">· demo metrics</span></h2>
              <div className="grid grid-cols-3 gap-2">
                <Stat icon={<Eye size={16} />} value={stats.views} label="Profile views" />
                <Stat icon={<MousePointerClick size={16} />} value={stats.taps} label="Listing taps" />
                <Stat icon={<Users size={16} />} value={stats.follows} label="New regulars" />
              </div>
            </div>

            <div>
              <h2 className="mb-2 font-display text-base font-bold text-ink">Plan &amp; billing</h2>
              <div className="space-y-2.5">
                {PLANS.map((p) => {
                  const current = p.id === tier;
                  return (
                    <div key={p.id} className={cn("rounded-2xl border p-4", current ? "border-coral bg-coral-soft/40" : "border-line bg-surface")}>
                      <div className="flex items-baseline justify-between">
                        <p className="font-display font-bold text-ink">{p.name}</p>
                        <p className="font-display font-extrabold text-ink">{p.price ? `₹${p.price.toLocaleString("en-IN")}` : "Free"}<span className="text-xs font-normal text-ink-faint">{p.price ? "/mo" : ""}</span></p>
                      </div>
                      <ul className="mt-2 space-y-1">
                        {p.perks.map((perk) => (
                          <li key={perk} className="flex items-center gap-1.5 text-sm text-ink-soft"><Check size={14} className="shrink-0 text-green" /> {perk}</li>
                        ))}
                      </ul>
                      <Button block variant={current ? "secondary" : "primary"} className="mt-3" disabled={current || !!paying} onClick={() => choosePlan(p.id)}>
                        {paying === p.id ? <><Loader2 className="animate-spin" size={16} /> Processing payment…</> : current ? "Current plan" : p.price ? `Upgrade — ₹${p.price.toLocaleString("en-IN")}/mo` : "Switch to Free"}
                      </Button>
                    </div>
                  );
                })}
              </div>
              {msg && <p className="mt-2 text-sm font-semibold text-green-ink">{msg}</p>}
              <p className="mt-2 text-center text-xs text-ink-faint">Payments are simulated in this build (sandbox). Going live is a credential swap — no rebuild.</p>
            </div>

            <div className="space-y-2">
              <div className={cn("flex items-center gap-3 rounded-2xl border border-line bg-surface p-4", tier === "free" && "opacity-60")}>
                <Megaphone className="text-coral" />
                <div className="flex-1"><p className="font-bold text-ink">Promote to nearby communities</p><p className="text-xs text-ink-soft">{tier !== "free" ? "Live — your listing is boosted to locals within 3 km." : "Upgrade to Pro to turn this on."}</p></div>
                {tier !== "free" && <Tag tone="green">On</Tag>}
              </div>
              <div className={cn("flex items-center gap-3 rounded-2xl border border-line bg-surface p-4", tier !== "premium" && "opacity-60")}>
                <TrendingUp className="text-green" />
                <div className="flex-1"><p className="font-bold text-ink">Sponsor a Spot or tournament</p><p className="text-xs text-ink-soft">{tier === "premium" ? "Available — put your brand on local games." : "Premium plan unlocks sponsorships."}</p></div>
                {tier === "premium" && <Tag tone="green">On</Tag>}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-3 text-center">
      <span className="mx-auto mb-1 grid size-8 place-items-center rounded-full bg-surface-2 text-ink-soft">{icon}</span>
      <p className="font-display text-lg font-extrabold tabular-nums text-ink">{value.toLocaleString("en-IN")}</p>
      <p className="text-[11px] leading-tight text-ink-faint">{label}</p>
    </div>
  );
}
