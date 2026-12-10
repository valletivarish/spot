"use client";

import { useEffect, useState } from "react";
import { AdCarousel } from "./AdCarousel";
import type { FeedAd } from "./SponsoredCard";

// Self-contained priority ad carousel for any Friends browse tab.
export function TopAd() {
  const [ads, setAds] = useState<FeedAd[]>([]);

  useEffect(() => {
    fetch("/api/ads/feed")
      .then((r) => r.json())
      .then((d) => setAds(d.ads ?? []))
      .catch(() => {});
  }, []);

  if (!ads.length) return null;
  return (
    <div className="rise mb-4">
      <AdCarousel ads={ads} />
    </div>
  );
}
