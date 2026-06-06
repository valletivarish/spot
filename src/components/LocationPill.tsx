"use client";

import { useEffect, useState, useCallback } from "react";
import { MapPin, Loader2, LocateFixed } from "lucide-react";

export function LocationPill() {
  const [place, setPlace] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/me/profile")
      .then((r) => r.json())
      .then((d) => setPlace(d?.neighborhood || d?.city || ""))
      .catch(() => {});
  }, []);

  const detect = useCallback(
    (reloadOnChange: boolean) => {
      if (typeof navigator === "undefined" || !("geolocation" in navigator)) return;
      setBusy(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const g = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
            ).then((r) => r.json());
            const neighborhood = g.locality || g.city || g.principalSubdivision || "Nearby";
            const city = g.city || g.principalSubdivision || "";
            await fetch("/api/me/location", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ lat: latitude, lng: longitude, city, neighborhood }),
            });
            setPlace((prev) => {
              if (reloadOnChange && prev && neighborhood !== prev) setTimeout(() => window.location.reload(), 250);
              return neighborhood;
            });
          } finally {
            setBusy(false);
          }
        },
        () => setBusy(false),
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    },
    []
  );

  // Take the real device location once, automatically, then on demand.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem("spot_geo_done")) {
      localStorage.setItem("spot_geo_done", "1");
      detect(true);
    }
  }, [detect]);

  return (
    <button
      onClick={() => detect(true)}
      className="press inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] font-semibold"
    >
      {busy ? <Loader2 size={13} className="animate-spin text-mint-deep" /> : <MapPin size={13} className="text-mint-deep" />}
      <span className="text-ink">{place || "Set your location"}</span>
      <LocateFixed size={12} className="text-ink-faint" />
    </button>
  );
}
