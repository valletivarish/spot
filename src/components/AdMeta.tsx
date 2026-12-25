"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { EyeOff, Info, MoreHorizontal } from "lucide-react";
import type { FeedAd } from "./SponsoredCard";
import { haptic } from "@/lib/haptics";

/** Counts the click (the business pays per click), then opens where the ad points. */
export async function openAd(ad: FeedAd, push: (href: string) => void) {
  let href = ad.ctaHref || "/";
  try {
    const r = await fetch(`/api/ads/${ad.id}/click`, { method: "POST" });
    const d = await r.json();
    href = d.ctaHref || href;
  } catch {}
  if (/^https?:\/\//.test(href)) window.open(href, "_blank", "noopener");
  else push(href);
}

/** "Not for me": never shown to this person again. */
export function hideAd(id: string) {
  fetch(`/api/ads/${id}/hide`, { method: "POST" }).catch(() => {});
}

/** "Sponsored · Near you · 1.2 km": honest about it being an ad, and about why it's here. */
export function adLabel(ad: FeedAd) {
  return ad.reason && ad.reason !== "Sponsored" ? `Sponsored · ${ad.reason}` : "Sponsored";
}

/**
 * A small "..." on an ad: why you're seeing it, and a way to hide it. The card stays one big tap
 * target; this sits on top of it (placed by the parent) and opens a sheet at the page level, so a
 * scrolling carousel or a rounded card never clips it.
 */
export function AdMenu({ ad, onHide, tone = "light", className = "" }: { ad: FeedAd; onHide: () => void; tone?: "light" | "dark"; className?: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);
  const why = ad.reason && ad.reason !== "Sponsored" ? `You're seeing it because: ${ad.reason.replace(/^./, (c) => c.toLowerCase())}.` : "It's shown to everyone on Spot.";

  return (
    <div className={`z-10 ${className}`}>
      <button
        type="button"
        aria-label="About this ad"
        aria-haspopup="dialog"
        onClick={(e) => {
          e.stopPropagation();
          haptic("tick");
          setOpen(true);
        }}
        className={`press grid size-8 place-items-center rounded-full ${tone === "dark" ? "bg-black/30 text-white backdrop-blur-md" : "bg-surface-2/90 text-ink-soft"}`}
      >
        <MoreHorizontal size={16} />
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[80]" onClick={() => setOpen(false)}>
            <div className="absolute inset-0 bg-black/35" aria-hidden />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="About this ad"
              onClick={(e) => e.stopPropagation()}
              className="rise absolute inset-x-0 bottom-0 mx-auto max-w-[440px] rounded-t-[28px] bg-bg px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3"
            >
              <div className="mx-auto h-1 w-10 rounded-full bg-line-strong" aria-hidden />
              <p className="mt-4 text-[12px] font-semibold uppercase tracking-wide text-ink-faint">About this ad</p>
              <p className="mt-1 font-display text-[19px] font-semibold leading-tight text-ink">{ad.business.name}</p>
              <p className="mt-2 flex gap-2 text-[14px] leading-snug text-ink-soft">
                <Info size={16} className="mt-0.5 shrink-0 text-ink-faint" />
                <span>{ad.business.name} paid to show this. {why} Ads never see who you are or what you do on Spot.</span>
              </p>
              <button
                onClick={() => {
                  haptic("tap");
                  hideAd(ad.id);
                  setOpen(false);
                  onHide();
                }}
                className="press mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-surface-2 text-[15px] font-semibold text-ink"
              >
                <EyeOff size={16} /> Hide this ad
              </button>
              <button onClick={() => setOpen(false)} className="press mt-1 h-11 w-full text-[14px] font-semibold text-ink-soft">
                Close
              </button>
              <a href="/advertise" className="block pb-1 text-center text-[12.5px] text-ink-faint underline underline-offset-2">Have a business? Advertise on Spot</a>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
