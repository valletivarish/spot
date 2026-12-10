"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, ArrowUpRight } from "lucide-react";
import type { FeedAd } from "./SponsoredCard";

// Priority ad placement: a swipeable, auto-rotating carousel so every eligible
// advertiser gets an equal, prominent slot at the top of the surface.
export function AdCarousel({ ads, accent = "mint" }: { ads: FeedAd[]; accent?: "mint" | "rose" }) {
  const router = useRouter();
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

  async function go(ad: FeedAd) {
    let href = ad.ctaHref || "/";
    try {
      const r = await fetch(`/api/ads/${ad.id}/click`, { method: "POST" });
      const d = await r.json();
      href = d.ctaHref || href;
    } catch {}
    if (/^https?:\/\//.test(href)) window.open(href, "_blank");
    else router.push(href);
  }

  if (!ads.length) return null;
  const ctaBg = accent === "rose" ? "bg-rose" : "bg-mint";
  const dot = accent === "rose" ? "bg-rose" : "bg-mint";

  return (
    <div>
      <div
        ref={trackRef}
        onScroll={onScroll}
        onPointerDown={() => (pauseUntil.current = Date.now() + 6000)}
        className="no-bar flex snap-x snap-mandatory overflow-x-auto"
      >
        {ads.map((ad) => (
          <div key={ad.id} className="w-full shrink-0 snap-center px-px">
            <button onClick={() => go(ad)} className="press lift block w-full overflow-hidden rounded-2xl border border-line bg-surface text-left" style={{ boxShadow: "var(--shadow-card)" }}>
              <div className="relative h-32 overflow-hidden">
                <img src={ad.cover} alt="" className="h-full w-full object-cover" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/20 to-transparent" />
                <span className="absolute left-2 top-2 rounded-full bg-bg/65 px-2 py-0.5 text-[11px] font-semibold text-ink backdrop-blur">Sponsored</span>
              </div>
              <div className="flex items-center gap-2 p-3">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 text-[11px] font-semibold text-ink-soft">
                    {ad.business.name}
                    {ad.business.verified && <BadgeCheck size={11} className={accent === "rose" ? "text-rose" : "text-mint-deep"} fill="currentColor" />}
                  </p>
                  <p className="truncate font-display text-[15px] font-semibold leading-tight text-ink">{ad.headline}</p>
                </div>
                <span className={`flex shrink-0 items-center gap-1 rounded-full ${ctaBg} px-3 py-2 text-[12px] font-semibold text-white`}>
                  {ad.ctaLabel} <ArrowUpRight size={13} />
                </span>
              </div>
            </button>
          </div>
        ))}
      </div>
      {ads.length > 1 && (
        <div className="mt-2 flex justify-center gap-1.5">
          {ads.map((_, i) => (
            <span key={i} aria-hidden className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ease-[var(--ease-out)] ${i === idx ? `w-5 ${dot}` : "w-1.5 bg-line-strong"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
