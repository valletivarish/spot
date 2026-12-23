"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FeedAd } from "./SponsoredCard";
import { AdMenu, adLabel, openAd } from "./AdMeta";

/**
 * One quiet ad that fits what's on screen: on a box-cricket group, a turf near you; on a book
 * club, a bookshop. Falls back to the best ad for you, or nothing. Never more than one.
 */
export function ContextAd({ interest, className = "" }: { interest: string; className?: string }) {
  const router = useRouter();
  const [ad, setAd] = useState<FeedAd | null>(null);

  useEffect(() => {
    if (!interest) return;
    fetch(`/api/ads/feed?ctx=${encodeURIComponent(interest)}&limit=1`)
      .then((r) => r.json())
      .then((d) => setAd(d.ads?.[0] ?? null))
      .catch(() => {});
  }, [interest]);

  if (!ad) return null;
  return (
    <div className={`relative ${className}`}>
      <button onClick={() => openAd(ad, router.push)} className="press flex w-full items-center gap-3 rounded-3xl border border-line bg-surface p-3 text-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ad.cover} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
        <span className="min-w-0 flex-1">
          <span className="block truncate pr-8 text-[12px] text-ink-faint">{adLabel(ad)}</span>
          <span className="mt-0.5 block line-clamp-2 font-display text-[16px] font-semibold leading-snug text-ink">{ad.headline}</span>
          <span className="mt-1 block truncate text-[13px]">
            <span className="font-semibold text-ink-soft">{ad.business.name}</span> · <span className="font-semibold text-mint-deep">{ad.ctaLabel}</span>
          </span>
        </span>
      </button>
      <AdMenu ad={ad} className="absolute right-2.5 top-2.5" onHide={() => setAd(null)} />
    </div>
  );
}
