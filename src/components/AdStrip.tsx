"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import type { FeedAd } from "./SponsoredCard";

// Slim sticky banner (a bar, not a card) - rotates text every few seconds.
export function AdStrip() {
  const router = useRouter();
  const [ads, setAds] = useState<FeedAd[]>([]);
  const [i, setI] = useState(0);

  useEffect(() => {
    fetch("/api/ads/feed").then((r) => r.json()).then((d) => setAds(d.ads ?? [])).catch(() => {});
  }, []);
  useEffect(() => {
    if (ads.length <= 1) return;
    const t = setInterval(() => setI((x) => (x + 1) % ads.length), 5000);
    return () => clearInterval(t);
  }, [ads.length]);

  if (!ads.length) return null;
  const ad = ads[i % ads.length];

  async function go() {
    let href = ad.ctaHref || "/";
    try {
      const r = await fetch(`/api/ads/${ad.id}/click`, { method: "POST" });
      const d = await r.json();
      href = d.ctaHref || href;
    } catch {}
    if (/^https?:\/\//.test(href)) window.open(href, "_blank");
    else router.push(href);
  }

  return (
    <button
      onClick={go}
      className="press flex w-full items-center gap-2.5 rounded-full border border-line bg-bg-2/95 px-2.5 py-2 backdrop-blur-xl"
      style={{ boxShadow: "var(--shadow-pop)" }}
    >
      <span className="shrink-0 rounded-full bg-mint-soft px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-mint-deep">Ad</span>
      <img src={ad.cover} alt="" className="size-7 shrink-0 rounded-full object-cover" />
      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
        {ad.headline}
        <span className="font-medium text-ink-faint"> · {ad.business.name}</span>
      </span>
      <ArrowUpRight size={16} className="shrink-0 text-mint-deep" />
    </button>
  );
}
