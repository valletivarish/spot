"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher, apiPost } from "@/lib/client";
import { useFlag } from "@/components/app/AppContext";
import { useLocation } from "@/components/app/LocationContext";
import { Button } from "@/components/ui/Button";

type Ad = { id: string; businessId: string; businessName: string; headline: string; body?: string; ctaLabel: string; ctaHref?: string; neighborhood: string; distanceKm?: number };

// A single Sponsored ad in the home feed (Spot Ads). Dark unless ads.enabled is
// flipped. Records an impression on view and bills the advertiser per tap.
export function SponsoredCard() {
  const adsOn = useFlag("ads.enabled");
  const { loc } = useLocation();
  const geo = loc?.lng ? `&lng=${loc.lng}&lat=${loc.lat}&city=${encodeURIComponent(loc.city ?? "")}` : "";
  const { data } = useSWR<{ ads: Ad[] }>(adsOn ? `/api/ads/feed?placement=feed${geo}` : null, fetcher);
  const router = useRouter();
  const ad = data?.ads?.[0];
  const seen = useRef<string | null>(null);

  useEffect(() => {
    if (ad && seen.current !== ad.id) { seen.current = ad.id; apiPost(`/api/ads/${ad.id}/event`, { type: "impression" }).catch(() => {}); }
  }, [ad?.id]);

  if (!ad) return null;
  async function go() {
    const r = await apiPost<{ href?: string }>(`/api/ads/${ad!.id}/event`, { type: "click" }).catch(() => ({ href: ad!.ctaHref }));
    router.push(r?.href || ad!.ctaHref || `/business/${ad!.businessId}`);
  }

  return (
    <section className="px-4 pt-3">
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-sm)]">
        <p className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">Sponsored</p>
        <p className="mt-1 font-display text-base font-bold text-ink">{ad.headline}</p>
        {ad.body && <p className="mt-0.5 text-sm text-ink-soft">{ad.body}</p>}
        <p className="mt-1 text-xs text-ink-faint">{ad.businessName} · {ad.neighborhood}{ad.distanceKm != null ? ` · ${ad.distanceKm.toFixed(1)} km` : ""}</p>
        <Button size="sm" className="mt-3" onClick={go}>{ad.ctaLabel}</Button>
      </div>
    </section>
  );
}
