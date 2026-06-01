"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { ActivityDTO } from "@/lib/dto";

// CARTO Voyager — clean, modern basemap (free, no API key).
const OSM_STYLE = {
  version: 8 as const,
  sources: {
    carto: {
      type: "raster" as const,
      tiles: [
        "https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
        "https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
        "https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
        "https://d.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
      ],
      tileSize: 256,
      attribution: "© OpenStreetMap © CARTO",
    },
  },
  layers: [{ id: "carto", type: "raster" as const, source: "carto" }],
};

export function MapView({
  activities,
  center,
}: {
  activities: ActivityDTO[];
  center?: [number, number];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: ref.current,
      style: OSM_STYLE,
      center: center ?? [77.6446, 12.9116],
      zoom: 13,
      attributionControl: false,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers: maplibregl.Marker[] = [];
    for (const a of activities) {
      if (a.lng == null || a.lat == null) continue;
      const el = document.createElement("button");
      el.className = "spot-marker";
      el.style.cssText =
        "display:flex;align-items:center;gap:4px;background:#FF5A3C;color:#fff;font:700 11px/1 system-ui;padding:5px 9px;border-radius:999px;box-shadow:0 4px 10px rgba(232,67,31,.4);border:2px solid #fff;cursor:pointer;white-space:nowrap";
      el.textContent = `${a.spotsLeft > 0 ? a.spotsLeft + " left" : "Full"}`;
      el.onclick = () => router.push(`/spots/${a.id}`);
      const m = new maplibregl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([a.lng, a.lat])
        .setPopup(
          new maplibregl.Popup({ offset: 18, closeButton: false }).setHTML(
            `<div style="font:600 13px system-ui;color:#1A1714">${a.title}</div><div style="font:500 12px system-ui;color:#6B625A">${a.venueName ?? a.neighborhood}</div>`
          )
        )
        .addTo(map);
      markers.push(m);
    }
    return () => markers.forEach((m) => m.remove());
  }, [activities, router]);

  return <div ref={ref} className="h-full w-full" />;
}
