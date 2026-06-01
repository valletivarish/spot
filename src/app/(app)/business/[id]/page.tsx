"use client";

import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { useState } from "react";
import { ArrowLeft, BadgeCheck, Megaphone, TrendingUp, Loader2 } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { CategoryCover } from "@/components/ui/CategoryCover";
import { Tag } from "@/components/ui/Tag";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);
type Biz = { id: string; name: string; category: string; neighborhood: string; verified: boolean; subscriptionTier?: string; claimed: boolean; canClaim: boolean };

export default function BusinessProfile() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, mutate } = useSWR<{ business: Biz; relatedCount: number }>(`/api/businesses/${id}`, fetcher);
  const [busy, setBusy] = useState(false);
  const b = data?.business;

  async function claim() {
    setBusy(true);
    try { await apiPost(`/api/businesses/${id}`); mutate(); } finally { setBusy(false); }
  }

  if (!b) return <div className="p-4"><Skeleton className="h-40 w-full" /><Skeleton className="mt-3 h-6 w-1/2" /></div>;
  const c = catOf(b.category);

  return (
    <div className="pb-10">
      <div className="relative">
        <CategoryCover color={c?.color ?? "#FF5A3C"} emoji={c?.emoji ?? "🏬"} id={b.category} className="h-40 w-full" rounded="rounded-none" />
        <button onClick={() => router.back()} className="absolute left-3 top-3 grid size-10 place-items-center rounded-full bg-paper/80 text-ink backdrop-blur"><ArrowLeft size={20} /></button>
      </div>
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl font-extrabold text-ink">{b.name}</h1>
          {b.verified && <BadgeCheck className="text-coral" />}
        </div>
        <p className="mt-1 text-ink-soft">{b.neighborhood} · {c?.label}</p>
        <div className="mt-2 flex gap-1.5">
          {b.subscriptionTier && b.subscriptionTier !== "free" && <Tag tone="amber">{b.subscriptionTier} partner</Tag>}
          <Tag tone="green">{data.relatedCount} nearby activities</Tag>
        </div>

        {b.canClaim ? (
          <Button block size="lg" className="mt-5" disabled={busy} onClick={claim}>
            {busy ? <Loader2 className="animate-spin" size={20} /> : "Claim this listing"}
          </Button>
        ) : (
          <div className="mt-5 rounded-2xl border border-green/30 bg-green-soft p-3 text-sm font-semibold text-green-ink">✓ Claimed</div>
        )}

        <div className="mt-5 space-y-2">
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
            <Megaphone className="text-coral" />
            <div><p className="font-bold text-ink">Promote to nearby communities</p><p className="text-xs text-ink-soft">Reach players & locals within 3 km.</p></div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
            <TrendingUp className="text-green" />
            <div><p className="font-bold text-ink">Sponsor a Spot or tournament</p><p className="text-xs text-ink-soft">Put your brand on the games people show up to.</p></div>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-ink-faint">Monetization surfaces are flag-gated — enabled per city once communities are dense.</p>
      </div>
    </div>
  );
}
