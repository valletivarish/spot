"use client";

import { useRouter } from "next/navigation";
import { BadgeCheck, ArrowUpRight } from "lucide-react";

export type FeedAd = {
  id: string;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  cover: string;
  business: { name: string; verified: boolean };
};

export function SponsoredCard({ ad }: { ad: FeedAd }) {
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
    <article className="overflow-hidden rounded-3xl border border-line bg-surface" style={{ boxShadow: "var(--shadow-card)" }}>
      <div className="flex items-center justify-between px-4 pt-3">
        <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-faint">Sponsored</span>
        <span className="flex items-center gap-1 text-[12px] font-bold text-ink">
          {ad.business.name}
          {ad.business.verified && <BadgeCheck size={13} className="text-mint-deep" fill="currentColor" />}
        </span>
      </div>
      <img src={ad.cover} alt="" className="mt-2.5 h-40 w-full object-cover" />
      <div className="p-4">
        <h3 className="font-display text-lg font-semibold leading-tight text-ink">{ad.headline}</h3>
        {ad.body && <p className="mt-1 text-[14px] leading-snug text-ink-soft">{ad.body}</p>}
        <button onClick={go} className="press mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-mint py-2.5 font-bold text-white">
          {ad.ctaLabel} <ArrowUpRight size={16} />
        </button>
      </div>
    </article>
  );
}
