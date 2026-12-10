"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type Pin = {
  id: string;
  title: string;
  venue: string;
  lat: number | null;
  lng: number | null;
};

export function PlansMap({
  plans,
  onPick,
}: {
  plans: Pin[];
  onPick: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const pts = plans.filter(
      (p): p is Pin & { lat: number; lng: number } =>
        typeof p.lat === "number" && typeof p.lng === "number",
    );
    const map = new maplibregl.Map({
      container: ref.current,
      style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
      center: pts.length ? [pts[0].lng, pts[0].lat] : [78.48, 17.43],
      zoom: 11,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "bottom-right",
    );

    map.on("load", () => {
      setReady(true);
      pts.forEach((p) => {
        const marker = new maplibregl.Marker({ color: "#0fae5f" })
          .setLngLat([p.lng, p.lat])
          .addTo(map);
        const el = marker.getElement();
        el.style.cursor = "pointer";
        el.addEventListener("click", () => onPick(p.id));
        marker.setPopup(
          new maplibregl.Popup({ offset: 24, closeButton: false }).setHTML(
            `<div style="font:600 13px system-ui;color:#13201a">${p.title}</div><div style="font:500 11px system-ui;color:#54635b">${p.venue || ""}</div>`,
          ),
        );
      });
      if (pts.length > 1) {
        const b = new maplibregl.LngLatBounds();
        pts.forEach((p) => b.extend([p.lng, p.lat]));
        map.fitBounds(b, { padding: 64, maxZoom: 14, duration: 0 });
      } else if (pts.length === 1) {
        map.setZoom(14);
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [plans, onPick]);

  // shimmer stands in until the first tiles land, then the map fades up over it
  return (
    <div
      className="relative h-[58dvh] w-full overflow-hidden rounded-3xl border border-line bg-surface-2"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      {!ready && <div aria-hidden className="skeleton absolute inset-0" />}
      <div
        ref={ref}
        className={`h-full w-full transition-opacity duration-300 ease-out ${ready ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
