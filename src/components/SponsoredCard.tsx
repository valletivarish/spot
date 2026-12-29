"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, ArrowUpRight } from "lucide-react";
import { adLabel, openAd } from "./AdMeta";

export type FeedAd = {
  id: string;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  cover: string;
  business: { name: string; verified: boolean };
  /** why this person sees it: "Near you · 1.2 km", "Because you're into Box Cricket" */
  reason?: string;
  reach?: "nearby" | "interest" | "everyone";
};

export function SponsoredCard({ ad }: { ad: FeedAd }) {
  const router = useRouter();

  const opening = useRef(false); // a double tap would count (and charge) the click twice
  async function go() {
    if (opening.current) return;
    opening.current = true;
    await openAd(ad, router.push);
    opening.current = false;
  }

  return (
    <article className="overflow-hidden rounded-3xl border border-line bg-surface">
      <div className="flex items-center justify-between px-4 pt-3">
        <span className="truncate text-[12px] text-ink-faint">{adLabel(ad)}</span>
        <span className="flex items-center gap-1 text-[12px] font-semibold text-ink">
          {ad.business.name}
          {ad.business.verified && <BadgeCheck size={13} className="text-mint-deep" fill="currentColor" />}
        </span>
      </div>
      <img src={ad.cover} alt="" className="mt-2.5 h-40 w-full object-cover" />
      <div className="p-4">
        <h3 className="font-display text-lg font-semibold leading-tight text-ink">{ad.headline}</h3>
        {ad.body && <p className="mt-1 text-[14px] leading-snug text-ink-soft">{ad.body}</p>}
        <button onClick={go} className="press mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-mint-soft text-[14px] font-semibold text-mint-deep">
          {ad.ctaLabel} <ArrowUpRight size={16} />
        </button>
      </div>
    </article>
  );
}
