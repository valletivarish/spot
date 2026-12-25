"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, ArrowUpRight } from "lucide-react";
import type { FeedAd } from "./SponsoredCard";
import { AdMenu, adLabel, openAd } from "./AdMeta";

// Priority ad placement: a swipeable, auto-rotating carousel so every eligible
// advertiser gets an equal, prominent slot at the top of the surface.
export function AdCarousel({ ads: given, accent = "mint" }: { ads: FeedAd[]; accent?: "mint" | "rose" }) {
  const router = useRouter();
  const [hidden, setHidden] = useState<string[]>([]);
  const ads = given.filter((a) => !hidden.includes(a.id));
  const trackRef = useRef<HTMLDivElement>(null);
  const pauseUntil = useRef(0); // auto-play paused while/after the user interacts
  const progUntil = useRef(0); // window where scroll events are our own (not the user's)
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (ads.length <= 1) return;
    const t = setInterval(() => {
      if (Date.now() < pauseUntil.current) return; // user is swiping, leave it alone
      setIdx((i) => {
        const next = (i + 1) % ads.length;
        const el = trackRef.current;
        if (el) {
          progUntil.current = Date.now() + 700;
          el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
        }
        return next;
      });
    }, 4500);
    return () => clearInterval(t);
  }, [ads.length]);

  function onScroll() {
    const el = trackRef.current;
    if (!el) return;
    if (Date.now() > progUntil.current) pauseUntil.current = Date.now() + 5000; // a real user scroll
    setIdx(Math.round(el.scrollLeft / el.clientWidth));
  }

  const go = (ad: FeedAd) => openAd(ad, router.push);

  if (!ads.length) return null;
  const tone = accent === "rose" ? "text-rose" : "text-mint-deep";

  return (
    <div>
      <div
        ref={trackRef}
        onScroll={onScroll}
        onPointerDown={() => (pauseUntil.current = Date.now() + 6000)}
        className="no-bar flex snap-x snap-mandatory overflow-x-auto"
      >
        {ads.map((ad) => (
          <div key={ad.id} className="relative w-full shrink-0 snap-center px-px">
            {/* Native, quiet: reads like a place card, never louder than real content */}
            <button onClick={() => go(ad)} className="press flex w-full items-center gap-3 rounded-3xl border border-line bg-surface p-3 text-left">
              <img src={ad.cover} alt="" className="size-[72px] shrink-0 rounded-2xl object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate pr-8 text-[12px] text-ink-faint">{adLabel(ad)}</span>
                <span className="mt-0.5 block truncate font-display text-[17px] font-semibold leading-tight text-ink">{ad.headline}</span>
                <span className="mt-1 flex min-w-0 items-center gap-1 text-[13px]">
                  <span className="truncate font-semibold text-ink-soft">{ad.business.name}</span>
                  {ad.business.verified && <BadgeCheck size={12} className={`shrink-0 ${tone}`} />}
                  <span className="text-ink-faint">·</span>
                  <span className={`flex shrink-0 items-center gap-0.5 font-semibold ${tone}`}>{ad.ctaLabel} <ArrowUpRight size={14} /></span>
                </span>
              </span>
            </button>
            <AdMenu ad={ad} className="absolute right-2.5 top-2.5" onHide={() => setHidden((h) => [...h, ad.id])} />
          </div>
        ))}
      </div>
      {ads.length > 1 && (
        <div className="mt-2.5 flex justify-center gap-1">
          {ads.map((_, i) => (
            <span key={i} aria-hidden className={`h-1 rounded-full transition-[width,background-color] duration-300 ease-[var(--ease-out)] ${i === idx ? "w-3 bg-ink-faint" : "w-1 bg-line-strong"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
