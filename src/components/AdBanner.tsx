"use client";

import { useRouter } from "next/navigation";
import { BadgeCheck, ArrowUpRight } from "lucide-react";
import type { FeedAd } from "./SponsoredCard";

// A compact, always-visible sponsored banner for the top of the feed, so an ad
// earns an impression even if the user never scrolls.
export function AdBanner({ ad, accent = "mint" }: { ad: FeedAd; accent?: "mint" | "rose" }) {
  const router = useRouter();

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
      className="press flex w-full items-center gap-3 rounded-3xl border border-line bg-surface p-2.5 text-left"
    >
      <img src={ad.cover} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 text-[11px] font-semibold text-ink-faint">
          Sponsored
          <span className="text-ink-soft">· {ad.business.name}</span>
          {ad.business.verified && <BadgeCheck size={11} className={accent === "rose" ? "text-rose" : "text-mint-deep"} fill="currentColor" />}
        </p>
        <p className="mt-0.5 truncate font-display text-[15px] font-semibold leading-tight text-ink">{ad.headline}</p>
      </div>
      <span className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-[12px] font-semibold ${accent === "rose" ? "bg-rose-soft text-rose" : "bg-mint-soft text-mint-deep"}`}>
        {ad.ctaLabel} <ArrowUpRight size={13} />
      </span>
    </button>
  );
}
