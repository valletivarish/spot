"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Radio } from "lucide-react";
import type { FeedAd } from "./SponsoredCard";

// Native sponsored entry styled like a live vibe room.
export function SponsoredVibe() {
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
    <button onClick={go} className="press flex w-full items-center gap-3 rounded-3xl border border-mint/40 bg-surface p-4 text-left" style={{ boxShadow: "var(--shadow-card)" }}>
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
        <Radio size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Sponsored</span>
        <h3 className="mt-1 truncate font-display text-base font-semibold text-ink">{ad.headline}</h3>
        <p className="truncate text-[12px] text-ink-soft">{ad.business.name}{ad.body ? ` · ${ad.body}` : ""}</p>
      </div>
      <span className="shrink-0 rounded-full bg-mint px-3 py-1.5 text-[12px] font-bold text-white">{ad.ctaLabel}</span>
    </button>
  );
}
