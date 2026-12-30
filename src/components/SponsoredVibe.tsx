"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FeedAd } from "./SponsoredCard";
import { AdMenu, adLabel, openAd } from "./AdMeta";
import { Skeleton } from "./Skeleton";

// Native sponsored row among the rooms: same surface and radius as content, quiet label, no live cues.
export function SponsoredVibe() {
  const router = useRouter();
  const [ad, setAd] = useState<FeedAd | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/ads/feed?limit=3")
      .then((r) => r.json())
      .then((d) => {
        const l: FeedAd[] = d.ads ?? [];
        if (l.length) setAd(l[0]);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  // Hold the slot while the ad loads so the list below does not jump when it lands.
  if (!loaded) return <Skeleton className="h-[96px] w-full rounded-3xl" />;
  if (!ad) return null;

  const go = () => openAd(ad, router.push);

  return (
    <div className="relative">
    <button onClick={go} className="press flex w-full items-center gap-3 rounded-3xl bg-surface p-3 text-left" style={{ boxShadow: "var(--shadow-card)" }}>
      {ad.cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ad.cover} alt="" className="size-[72px] shrink-0 rounded-2xl object-cover" />
      ) : (
        <span className="size-[72px] shrink-0 rounded-2xl bg-surface-2" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate pr-8 text-[12.5px] text-ink-soft">{adLabel(ad)}</p>
        <h3 className="mt-0.5 line-clamp-2 font-display text-[16px] font-semibold leading-snug text-ink">{ad.headline}</h3>
        <p className="mt-1 truncate text-[13px]"><span className="font-semibold text-ink-soft">{ad.business.name}</span> · <span className="font-semibold text-mint-deep">{ad.ctaLabel}</span></p>
      </div>
    </button>
    <AdMenu ad={ad} className="absolute right-2.5 top-2.5" onHide={() => setAd(null)} />
    </div>
  );
}
