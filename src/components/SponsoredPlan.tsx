"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { FeedAd } from "./SponsoredCard";

// Native promoted entry styled like a plan card (not the generic ad card).
export function SponsoredPlan() {
  const router = useRouter();
  const [ad, setAd] = useState<FeedAd | null>(null);

  useEffect(() => {
    fetch("/api/ads/feed")
      .then((r) => r.json())
      .then((d) => {
        const l: FeedAd[] = d.ads ?? [];
        if (l.length) setAd(l[Math.floor(Math.random() * l.length)]);
      })
      .catch(() => {});
  }, []);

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

  // Native plan shape (photo card + title below), with a quiet "Sponsored" label: never louder than real plans.
  return (
    <button onClick={go} className="press lift group block w-full rounded-[28px] text-left">
      <div className="relative aspect-[21/9] overflow-hidden rounded-[28px] bg-surface-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ad.cover}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out [@media(hover:hover)]:group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
        <span className="absolute bottom-3 left-3.5 text-[13px] font-semibold text-white">{ad.business.name}</span>
      </div>
      <div className="px-1 pt-3">
        <p className="text-[12px] text-ink-faint">Sponsored</p>
        <h3 className="mt-0.5 font-display text-[18px] font-semibold leading-tight text-ink">{ad.headline}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-[13.5px] text-ink-soft">
          {ad.body && <span className="line-clamp-1 min-w-0">{ad.body}</span>}
          <span className="shrink-0 font-semibold text-mint-deep">{ad.ctaLabel}</span>
        </p>
      </div>
    </button>
  );
}
