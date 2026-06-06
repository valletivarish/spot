"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Megaphone } from "lucide-react";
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

  return (
    <button onClick={go} className="press block w-full rounded-3xl border border-mint/40 bg-surface p-4 text-left" style={{ boxShadow: "var(--shadow-card)" }}>
      <div className="flex items-center gap-1.5">
        <span className="flex items-center gap-1 rounded-full bg-mint px-2.5 py-0.5 text-[11px] font-bold text-white">
          <Megaphone size={11} /> Promoted
        </span>
        <span className="text-[11px] font-semibold text-ink-soft">{ad.business.name}</span>
      </div>
      <div className="mt-2.5 flex gap-3">
        <img src={ad.cover} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-semibold leading-tight text-ink">{ad.headline}</h3>
          {ad.body && <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-soft">{ad.body}</p>}
        </div>
      </div>
      <span className="press mt-3 block w-full rounded-full bg-mint-soft py-2 text-center text-[13px] font-bold text-mint-deep">{ad.ctaLabel}</span>
    </button>
  );
}
