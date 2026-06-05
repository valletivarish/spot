"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { useState } from "react";
import { ArrowLeft, BadgeCheck, MapPin, Loader2, Ticket, Megaphone, ChevronRight } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { bizCategory } from "@/lib/marketing";
import { CategoryCover } from "@/components/ui/CategoryCover";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

type Biz = { id: string; name: string; category: string; bizType?: string; neighborhood: string; verified: boolean; claimed: boolean; canClaim: boolean; isOwner: boolean };
type OfferRow = { id: string; title: string; deal: string; status: string; claimedCount: number; redemptionCap: number };
type Data = { business: Biz; relatedCount: number; offers: OfferRow[] };

// The PUBLIC business page. One clean thing for everyone: what the place is and the
// offers a diner can claim. No money, no wallet, no dashboards ever live here, owners
// manage all of that inside the separate Spot for Business cockpit.
export default function BusinessProfile() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, mutate } = useSWR<Data>(`/api/businesses/${id}`, fetcher);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);

  const b = data?.business;

  async function claim() {
    setBusy(true);
    try { await apiPost(`/api/businesses/${id}`); await mutate(); } finally { setBusy(false); }
  }
  async function getOffer(offerId: string) {
    setBusy(true); setMsg(null);
    try {
      const r = await apiPost<{ code: string }>(`/api/offers/${offerId}/claim`);
      setCode(r.code); await mutate();
    } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  }

  if (!b) return <div className="p-4"><Skeleton className="h-40 w-full" /><Skeleton className="mt-3 h-6 w-1/2" /></div>;
  const cat = bizCategory(b.bizType ?? b.category);
  const offers = data!.offers ?? [];

  return (
    <div className="pb-28">
      <div className="relative">
        <CategoryCover color="#FF5A3C" id={b.bizType ?? b.category} className="h-40 w-full" rounded="rounded-none" />
        <button onClick={() => router.back()} className="absolute left-3 top-3 grid size-10 place-items-center rounded-full bg-paper text-ink"><ArrowLeft size={20} /></button>
      </div>

      <div className="px-4 pt-4">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl font-extrabold text-ink">{b.name}</h1>
          {b.verified && <BadgeCheck className="text-coral" />}
        </div>
        <p className="mt-1 text-ink-soft">{b.neighborhood}{cat ? ` · ${cat.label}` : ""}</p>

        {/* Owner: one quiet entry into the separate management space. Nothing else. */}
        {b.isOwner && (
          <Link href={`/business/${id}/marketing`} className="mt-4 flex items-center gap-3 rounded-2xl border border-coral/30 bg-coral-soft/50 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coral text-white"><Megaphone size={18} /></span>
            <div className="min-w-0 flex-1">
              <p className="font-display font-bold text-ink">You manage this business</p>
              <p className="text-xs text-ink-soft">Open your cockpit for offers, WhatsApp, reviews and growth.</p>
            </div>
            <ChevronRight size={18} className="shrink-0 text-ink-faint" />
          </Link>
        )}

        {/* About */}
        <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
          <p className="font-display font-bold text-ink">About</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">{cat?.label ?? "Local"} in {b.neighborhood}.</p>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft"><MapPin size={14} className="text-coral" /> {b.neighborhood}</p>
        </div>

        {/* Offers — diners claim; owners just see them listed (manage in the cockpit). */}
        {offers.length > 0 && (
          <div className="mt-4">
            <h2 className="mb-2 font-display text-base font-bold text-ink">Offers</h2>
            <div className="space-y-2">
              {offers.map((o) => (
                <div key={o.id} className="rounded-2xl border border-coral/30 bg-coral-soft/40 p-4">
                  <p className="flex items-center gap-1.5 font-display font-bold text-ink"><Ticket size={16} className="text-coral" /> {o.title}</p>
                  <p className="mt-0.5 text-sm text-ink-soft">{o.deal}</p>
                  {!b.isOwner && (
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-xs text-ink-faint">{o.claimedCount} claimed{o.redemptionCap ? ` of ${o.redemptionCap}` : ""}</span>
                      <Button size="sm" disabled={busy} onClick={() => getOffer(o.id)}>{busy ? <Loader2 className="animate-spin" size={14} /> : "Get offer"}</Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {!b.isOwner && <p className="mt-2 text-center text-xs text-ink-faint">Always free for you. Show your code at the counter.</p>}
          </div>
        )}

        {/* Diner-only: subtle claim entry for a real owner of an unclaimed listing */}
        {!b.isOwner && (b.canClaim ? (
          <button onClick={claim} disabled={busy} className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line-strong px-4 py-3 text-sm font-semibold text-ink-soft hover:border-coral">
            {busy ? <Loader2 className="animate-spin" size={16} /> : <>Own this business? <span className="text-coral-ink">Claim it</span></>}
          </button>
        ) : (
          <p className="mt-4 text-center text-xs text-ink-faint">Verified business on Spot</p>
        ))}
        {msg && <p className="mt-2 text-center text-sm font-semibold text-coral-ink">{msg}</p>}
      </div>

      {/* claimed-code modal (diner) */}
      {code && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-6" role="dialog">
          <button aria-label="Close" className="absolute inset-0 bg-black/60" onClick={() => setCode(null)} />
          <div className="relative z-10 w-full max-w-[320px] rounded-3xl border border-line bg-paper p-6 text-center">
            <p className="text-sm font-semibold text-ink-soft">Show this at the counter</p>
            <p className="my-3 font-mono text-4xl font-extrabold tracking-[0.3em] text-coral">{code}</p>
            <p className="text-xs text-ink-faint">One-time code. Staff confirm it to apply your offer. You pay nothing to Spot.</p>
            <Button block className="mt-4" onClick={() => setCode(null)}>Done</Button>
          </div>
        </div>
      )}
    </div>
  );
}
