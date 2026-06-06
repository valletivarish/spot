"use client";

import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type Pin = { id: string; title: string; venue: string; lat: number | null; lng: number | null };
type Ad = { id: string; headline: string; body: string; ctaLabel: string; ctaHref: string; cover: string; business: { name: string; verified: boolean } };

// Famous Hyderabad landmarks where sponsor billboards stand in the 3D city.
// Central Hussain Sagar cluster first so several frame together on open; the
// wider-flung icons reward panning.
const LANDMARKS = [
  { name: "Tank Bund", lng: 78.4738, lat: 17.4239 },
  { name: "Necklace Road", lng: 78.464, lat: 17.4256 },
  { name: "Lumbini Park", lng: 78.4717, lat: 17.412 },
  { name: "Birla Mandir", lng: 78.4691, lat: 17.4062 },
  { name: "Hi-Tech City", lng: 78.3772, lat: 17.4435 },
  { name: "Charminar", lng: 78.4747, lat: 17.3616 },
  { name: "Golconda Fort", lng: 78.4011, lat: 17.3833 },
  { name: "KBR Park", lng: 78.428, lat: 17.418 },
];

// Bump Unsplash/picsum covers toward 4K so the billboards stay crisp.
function hi(url: string) {
  if (!url) return url;
  if (url.includes("images.unsplash.com")) return url.replace(/([?&])w=\d+/, "$1w=1600").includes("w=") ? url.replace(/([?&])w=\d+/, "$1w=1600") : url + (url.includes("?") ? "&" : "?") + "w=1600&q=80&auto=format";
  if (url.includes("picsum.photos")) return url.replace(/\/\d+\/\d+/, "/1200/800");
  return url;
}

async function recordClick(ad: Ad) {
  let href = ad.ctaHref || "/";
  try {
    const r = await fetch(`/api/ads/${ad.id}/click`, { method: "POST" });
    const d = await r.json();
    href = d.ctaHref || href;
  } catch {}
  if (/^https?:\/\//.test(href)) window.open(href, "_blank");
}

function billboardEl(ad: Ad, place: string): HTMLElement {
  const el = document.createElement("div");
  el.style.cssText = "cursor:pointer;width:138px;will-change:transform;animation:bbPop .5s cubic-bezier(.16,1,.3,1) both;";
  el.innerHTML = `
    <div style="position:relative;border-radius:13px;overflow:hidden;background:#fff;box-shadow:0 14px 30px -8px rgba(8,20,14,.45);border:1px solid rgba(8,20,14,.08)">
      <span style="position:absolute;top:6px;left:6px;z-index:2;background:rgba(8,20,14,.62);color:#fff;font:800 7px system-ui;letter-spacing:.12em;padding:2px 6px;border-radius:5px;backdrop-filter:blur(4px)">SPONSORED</span>
      <img src="${hi(ad.cover)}" alt="" style="width:100%;height:78px;object-fit:cover;display:block"/>
      <div style="padding:6px 9px 9px">
        <div style="font:800 8.5px system-ui;letter-spacing:.07em;text-transform:uppercase;color:#0a8b4b">${ad.business.name}</div>
        <div style="font:700 12px/1.18 system-ui;color:#13201a;margin-top:1px;max-height:28px;overflow:hidden">${ad.headline}</div>
        <span style="margin-top:6px;display:inline-block;background:#0fae5f;color:#fff;font:800 9px system-ui;padding:3px 9px;border-radius:999px">${ad.ctaLabel || "Open"}</span>
      </div>
    </div>
    <div style="width:4px;height:26px;margin:0 auto;background:linear-gradient(#8aa39a,#c7d4cf)"></div>
    <div style="width:34px;height:5px;margin:-1px auto 0;background:rgba(8,20,14,.22);border-radius:50%;filter:blur(2px)"></div>
    <div style="text-align:center;margin-top:2px;font:800 8px system-ui;letter-spacing:.08em;text-transform:uppercase;color:#54635b">${place}</div>
  `;
  el.addEventListener("click", () => recordClick(ad));
  return el;
}

export function Billboard3DMap({ plans, onPickPlan }: { plans: Pin[]; onPickPlan: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: ref.current,
      style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
      center: [78.4705, 17.418],
      zoom: 14.2,
      pitch: 60,
      bearing: -20,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");

    map.on("load", async () => {
      // True 3D buildings from the CARTO vector source (render_height field).
      try {
        map.addLayer({
          id: "3d-buildings",
          source: "carto",
          "source-layer": "building",
          type: "fill-extrusion",
          minzoom: 12,
          paint: {
            "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 12], 0, "#e6ece8", 30, "#d2ded7", 90, "#b9cabf"],
            // OSM height data is sparse in India, so scale up what exists and give
            // unknowns a believable mid-rise so the skyline actually reads as 3D.
            "fill-extrusion-height": ["*", ["coalesce", ["get", "render_height"], 14], 1.5],
            "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
            "fill-extrusion-opacity": 0.92,
          },
        });
      } catch {}

      // Plan pins (the neighborhood's real plans) as small mint markers.
      plans
        .filter((p): p is Pin & { lat: number; lng: number } => typeof p.lat === "number" && typeof p.lng === "number")
        .forEach((p) => {
          const m = new maplibregl.Marker({ color: "#0a8b4b", scale: 0.7 }).setLngLat([p.lng, p.lat]).addTo(map);
          const el = m.getElement();
          el.style.cursor = "pointer";
          el.addEventListener("click", () => onPickPlan(p.id));
          m.setPopup(new maplibregl.Popup({ offset: 18, closeButton: false }).setHTML(`<div style="font:700 12px system-ui;color:#13201a">${p.title}</div><div style="font:500 10px system-ui;color:#54635b">${p.venue || ""}</div>`));
        });

      // Sponsor billboards at famous landmarks.
      try {
        const r = await fetch("/api/ads/feed").then((x) => x.json());
        const ads: Ad[] = r.ads ?? [];
        ads.slice(0, LANDMARKS.length).forEach((ad, i) => {
          const L = LANDMARKS[i];
          new maplibregl.Marker({ element: billboardEl(ad, L.name), anchor: "bottom" }).setLngLat([L.lng, L.lat]).addTo(map);
        });
      } catch {}
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [plans, onPickPlan]);

  return (
    <>
      <style>{`@keyframes bbPop{from{opacity:0;transform:translateY(10px) scale(.9)}to{opacity:1;transform:translateY(0) scale(1)}}`}</style>
      <div ref={ref} className="h-[72dvh] w-full overflow-hidden rounded-3xl border border-line" style={{ boxShadow: "var(--shadow-card)" }} />
    </>
  );
}
