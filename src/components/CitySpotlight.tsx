"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ArrowLeft, Loader2 } from "lucide-react";

type Ad = { id: string; headline: string; body: string; ctaLabel: string; ctaHref: string; cover: string; business: { name: string; verified: boolean } };

// Famous, genuinely built-up Hyderabad places so the 3D skyline reads at each stop.
// Per-stop bearing gives the camera a fresh angle on every fly.
const LANDMARKS = [
  { name: "Hi-Tech City", lng: 78.3772, lat: 17.4435, bearing: -24 },
  { name: "Tank Bund", lng: 78.4738, lat: 17.4239, bearing: 22 },
  { name: "Charminar", lng: 78.4747, lat: 17.3616, bearing: -14 },
  { name: "Banjara Hills", lng: 78.436, lat: 17.415, bearing: 30 },
  { name: "Gachibowli", lng: 78.3489, lat: 17.44, bearing: -32 },
  { name: "Jubilee Hills", lng: 78.409, lat: 17.431, bearing: 14 },
];

function hi(url: string) {
  if (!url) return url;
  if (url.includes("images.unsplash.com")) return /[?&]w=\d+/.test(url) ? url.replace(/([?&])w=\d+/, "$1w=1200") : url + (url.includes("?") ? "&" : "?") + "w=1200&q=80&auto=format";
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

function billboardEl(ad: Ad): HTMLElement {
  const el = document.createElement("div");
  el.style.cssText = "cursor:pointer;width:188px;animation:bbPop .55s cubic-bezier(.16,1,.3,1) both";
  el.innerHTML = `
    <div style="position:relative;border-radius:17px;overflow:hidden;background:#fff;box-shadow:0 24px 46px -12px rgba(8,20,14,.55);border:1px solid rgba(8,20,14,.08)">
      <span style="position:absolute;top:8px;left:8px;z-index:2;background:rgba(8,20,14,.62);color:#fff;font:800 8px system-ui;letter-spacing:.14em;padding:3px 7px;border-radius:6px;backdrop-filter:blur(6px)">SPONSORED</span>
      <img src="${hi(ad.cover)}" alt="" style="width:100%;height:108px;object-fit:cover;display:block"/>
      <div style="padding:10px 12px 12px">
        <div style="font:800 9px system-ui;letter-spacing:.08em;text-transform:uppercase;color:#0a8b4b">${ad.business.name}</div>
        <div style="font:700 15px/1.16 system-ui;color:#13201a;margin-top:2px">${ad.headline}</div>
        <div style="margin-top:10px;text-align:center;background:#0fae5f;color:#fff;font:800 11px system-ui;padding:8px;border-radius:11px">${ad.ctaLabel || "Open"}</div>
      </div>
    </div>
    <div style="width:5px;height:36px;margin:0 auto;background:linear-gradient(#7d978d,#cbd8d2)"></div>
    <div style="width:42px;height:7px;margin:-2px auto 0;background:rgba(8,20,14,.22);border-radius:50%;filter:blur(3px)"></div>
  `;
  el.addEventListener("click", () => recordClick(ad));
  return el;
}

function dotEl(): HTMLElement {
  const el = document.createElement("div");
  el.style.cssText = "width:12px;height:12px;border-radius:50%;background:#0fae5f;border:2px solid #fff;box-shadow:0 2px 6px rgba(8,20,14,.4)";
  return el;
}

export function CitySpotlight() {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const billboardRef = useRef<maplibregl.Marker | null>(null);
  const adsRef = useRef<Ad[]>([]);
  const pausedRef = useRef(false);
  const advanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [ads, setAds] = useState<Ad[]>([]);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);

  function focus(i: number) {
    const map = mapRef.current;
    const list = adsRef.current;
    if (!map || !list.length) return;
    const n = list.length;
    const idx = ((i % n) + n) % n;
    const L = LANDMARKS[idx % LANDMARKS.length];
    map.flyTo({ center: [L.lng, L.lat], zoom: 15.7, pitch: 62, bearing: L.bearing, duration: 2600, offset: [0, 70], essential: true });
    if (billboardRef.current) billboardRef.current.remove();
    billboardRef.current = new maplibregl.Marker({ element: billboardEl(list[idx]), anchor: "bottom" }).setLngLat([L.lng, L.lat]).addTo(map);
  }

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const L0 = LANDMARKS[0];
    const map = new maplibregl.Map({
      container: ref.current,
      style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
      center: [L0.lng, L0.lat],
      zoom: 15.5,
      pitch: 62,
      bearing: L0.bearing,
      attributionControl: false,
    });
    mapRef.current = map;
    map.on("dragstart", () => {
      pausedRef.current = true;
    });
    map.on("load", async () => {
      try {
        map.addLayer({
          id: "3d-buildings",
          source: "carto",
          "source-layer": "building",
          type: "fill-extrusion",
          minzoom: 13,
          paint: {
            "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 12], 0, "#e6ece8", 30, "#d2ded7", 90, "#b9cabf"],
            "fill-extrusion-height": ["*", ["coalesce", ["get", "render_height"], 14], 1.5],
            "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
            "fill-extrusion-opacity": 0.92,
          },
        });
      } catch {}
      LANDMARKS.forEach((L) => {
        new maplibregl.Marker({ element: dotEl(), anchor: "center" }).setLngLat([L.lng, L.lat]).addTo(map);
      });
      try {
        const r = await fetch("/api/ads/feed").then((x) => x.json());
        const list: Ad[] = (r.ads ?? []).slice(0, LANDMARKS.length);
        adsRef.current = list;
        setAds(list);
        setReady(true);
        focus(0);
      } catch {
        setReady(true);
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (ready) focus(active);
  }, [active, ready]);

  useEffect(() => {
    if (!ready || ads.length < 2) return;
    if (advanceRef.current) clearTimeout(advanceRef.current);
    advanceRef.current = setTimeout(() => {
      if (!pausedRef.current) setActive((a) => (a + 1) % ads.length);
    }, 6500);
    return () => {
      if (advanceRef.current) clearTimeout(advanceRef.current);
    };
  }, [active, ready, ads.length]);

  const place = LANDMARKS[active % LANDMARKS.length]?.name ?? "";

  return (
    <div className="fixed inset-0 z-[60] mx-auto max-w-[440px] overflow-hidden bg-bg">
      <style>{`@keyframes bbPop{from{opacity:0;transform:translateY(12px) scale(.92)}to{opacity:1;transform:translateY(0) scale(1)}}`}</style>
      <div ref={ref} className="absolute inset-0" />

      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-bg/40 to-transparent" />
      <div className="absolute inset-x-0 top-0 flex items-center gap-3 p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <button onClick={() => router.back()} className="press grid size-10 place-items-center rounded-full bg-surface text-ink" style={{ boxShadow: "var(--shadow-pop)" }} aria-label="Back">
          <ArrowLeft size={19} />
        </button>
        <div className="rounded-2xl bg-surface/95 px-3.5 py-2 backdrop-blur" style={{ boxShadow: "var(--shadow-pop)" }}>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-mint-deep">Spot spotlight</p>
          <p className="font-display text-[15px] font-semibold leading-tight text-ink">{place}</p>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 pb-[max(1rem,env(safe-area-inset-bottom))] pt-12">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg/55 to-transparent" />
        <p className="relative mb-2 px-4 text-[11px] font-bold uppercase tracking-[0.16em] text-ink-soft">Sponsored spots near you</p>
        <div className="no-bar relative flex gap-2 overflow-x-auto px-4">
          {ads.map((ad, i) => (
            <button
              key={ad.id}
              onClick={() => {
                pausedRef.current = true;
                setActive(i);
              }}
              className={`press flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 transition-colors ${i === active ? "bg-mint text-white" : "bg-surface text-ink"}`}
              style={{ boxShadow: "var(--shadow-pop)" }}
            >
              <img src={hi(ad.cover)} alt="" className="size-7 rounded-full object-cover" />
              <span className="text-[12px] font-bold">{ad.business.name}</span>
            </button>
          ))}
        </div>
      </div>

      {!ready && (
        <div className="absolute inset-0 grid place-items-center bg-bg">
          <Loader2 className="animate-spin text-mint" />
        </div>
      )}
    </div>
  );
}
