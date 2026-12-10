"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FeedAd } from "./SponsoredCard";
import { Skeleton } from "./Skeleton";

// Native sponsored row among the rooms: same surface and radius as content, quiet label, no live cues.
export function SponsoredVibe() {
  const router = useRouter();
  const [ad, setAd] = useState<FeedAd | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/ads/feed")
      .then((r) => r.json())
      .then((d) => {
        const l: FeedAd[] = d.ads ?? [];
        if (l.length) setAd(l[Math.floor(Math.random() * l.length)]);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  // Hold the slot while the ad loads so the list below does not jump when it lands.
  if (!loaded) return <Skeleton className="h-[96px] w-full rounded-3xl" />;
  if (!ad) return null;

  async function go() {
    let href = ad!.ctaHref || "/";
    try {
      const r = await fetch(`/api/ads/${ad!.id}/click`, { method: "POST" });
      const d = await r.json();
      href = d.ctaHref || href;
    } catch {}
    if (/^https?:\/\//.test(href)) window.open(href, "_blank");
    else router.push(href);
  }

  return (
    <button onClick={go} className="press flex w-full items-center gap-3 rounded-3xl bg-surface p-3 text-left" style={{ boxShadow: "var(--shadow-card)" }}>
      {ad.cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ad.cover} alt="" className="size-[72px] shrink-0 rounded-2xl object-cover" />
      ) : (
        <span className="size-[72px] shrink-0 rounded-2xl bg-surface-2" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-ink-faint">Sponsored · {ad.business.name}</p>
        <h3 className="mt-0.5 line-clamp-2 font-display text-[16px] font-semibold leading-snug text-ink">{ad.headline}</h3>
        <p className="mt-1 text-[13px] font-semibold text-mint-deep">{ad.ctaLabel}</p>
      </div>
    </button>
  );
}
