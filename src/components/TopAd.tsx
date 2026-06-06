"use client";

import { useEffect, useState } from "react";
import { AdBanner } from "./AdBanner";
import type { FeedAd } from "./SponsoredCard";

// Self-contained sponsored banner for any Friends browse tab. Fetches the
// eligible (geo + budget) ads and shows one, so an ad is seen no matter which
// tab the user opens, not just Home.
export function TopAd() {
  const [ad, setAd] = useState<FeedAd | null>(null);

  useEffect(() => {
    fetch("/api/ads/feed")
      .then((r) => r.json())
      .then((d) => {
        const list: FeedAd[] = d.ads ?? [];
        if (list.length) setAd(list[Math.floor(Math.random() * list.length)]);
      })
      .catch(() => {});
  }, []);

  if (!ad) return null;
  return (
    <div className="mb-4">
      <AdBanner ad={ad} />
    </div>
  );
}
