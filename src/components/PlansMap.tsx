"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { WhenChip } from "@/components/ui";

type Pin = {
  id: string;
  title: string;
  venue: string;
  lat: number | null;
  lng: number | null;
  cover?: string;
  startAt?: string;
  durationMins?: number;
  going?: number;
};

// Pins are the plan photos themselves; tapping one raises a peek card, tapping the card opens the plan.
export function PlansMap({ plans, onPick }: { plans: Pin[]; onPick: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = useState(false);
  const [sel, setSel] = useState<Pin[] | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const pts = plans.filter((p): p is Pin & { lat: number; lng: number } => typeof p.lat === "number" && typeof p.lng === "number");
    // Frame the city of the soonest plan (within ~40 km), not every city at once.
    const near = pts.length ? pts.filter((p) => Math.hypot(p.lat - pts[0].lat, p.lng - pts[0].lng) < 0.4) : [];
    const map = new maplibregl.Map({
      container: ref.current,
      style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
      center: pts.length ? [pts[0].lng, pts[0].lat] : [78.48, 17.43],
      zoom: 11,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    map.on("load", () => {
      setReady(true);
      // one pin per place; plans at the same venue share it and show a count
      const spots = new Map<string, (Pin & { lat: number; lng: number })[]>();
      pts.forEach((p) => {
        const k = `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
        spots.set(k, [...(spots.get(k) ?? []), p]);
      });
      spots.forEach((here) => {
        const p = here[0];
        const el = document.createElement("button");
        el.type = "button";
        el.setAttribute("aria-label", p.title);
        el.style.cssText =
          "width:44px;height:44px;border-radius:9999px;border:3px solid #fff;background:#d6f3e3 center/cover no-repeat;box-shadow:0 6px 16px -4px rgba(18,40,28,.45);cursor:pointer;";
        if (p.cover) el.style.backgroundImage = `url("${p.cover.replace("w=1200", "w=160")}")`;
        if (here.length > 1) {
          el.setAttribute("aria-label", `${here.length} plans at ${p.venue || p.title}`);
          const n = document.createElement("span");
          n.textContent = String(here.length);
          n.style.cssText =
            "position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;padding:0 5px;border-radius:9999px;background:#0a8447;color:#fff;font:600 11px/20px system-ui;border:2px solid #fff;";
          el.appendChild(n);
        }
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          setSel(here);
          map.easeTo({ center: [p.lng, p.lat], duration: reduce ? 0 : 400 });
        });
        new maplibregl.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map);
      });
      map.on("click", () => setSel(null));
      if (near.length > 1) {
        const b = new maplibregl.LngLatBounds();
        near.forEach((p) => b.extend([p.lng, p.lat]));
        map.fitBounds(b, { padding: 64, maxZoom: 14, duration: 0 });
      } else if (near.length === 1) {
        map.setZoom(14);
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [plans, reduce]);

  // shimmer stands in until the first tiles land, then the map fades up over it
  return (
    <div className="relative h-[62dvh] w-full overflow-hidden rounded-[28px] bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
      {!ready && <div aria-hidden className="skeleton absolute inset-0" />}
      <div ref={ref} className={`h-full w-full transition-opacity duration-300 ease-out ${ready ? "opacity-100" : "opacity-0"}`} />
      <AnimatePresence>
        {sel && (
          <motion.div
            key={sel[0].id}
            initial={{ opacity: 0, y: reduce ? 0 : 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : 10, transition: { duration: 0.12 } }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
            className="no-bar absolute inset-x-0 bottom-3 flex snap-x snap-mandatory scroll-px-3 gap-2 overflow-x-auto px-3"
          >
            {sel.map((p) => (
              <button
                key={p.id}
                onClick={() => onPick(p.id)}
                className={`press flex shrink-0 snap-start items-center gap-3 rounded-3xl bg-surface p-2.5 pr-4 text-left ${sel.length > 1 ? "w-[85%]" : "w-full"}`}
                style={{ boxShadow: "var(--shadow-pop)" }}
              >
                {p.cover && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.cover} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
                )}
                <span className="min-w-0 flex-1">
                  {p.startAt && <WhenChip start={p.startAt} durationMins={p.durationMins} />}
                  <span className="mt-1 block truncate font-display text-[17px] font-semibold leading-tight text-ink">{p.title}</span>
                  <span className="block truncate text-[12.5px] text-ink-soft">
                    {p.venue}
                    {p.going ? ` · ${p.going} going` : ""}
                  </span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-ink-faint" />
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
