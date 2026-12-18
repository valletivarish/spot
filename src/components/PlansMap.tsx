"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BadgeCheck, ChevronRight, Gift } from "lucide-react";
import type { Perk } from "@/lib/perks";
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

// Sponsors' perks: a small gold gift pin at the real place, so a deal next to your plan is easy to spot
const GIFT_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7a4a00" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg>';

// Pins are the plan photos themselves; tapping one raises a peek card, tapping the card opens the plan.
export function PlansMap({ plans, onPick, onPerk }: { plans: Pin[]; onPick: (id: string) => void; onPerk?: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = useState(false);
  const [sel, setSel] = useState<Pin[] | null>(null);
  const [perks, setPerks] = useState<Perk[]>([]);
  const [showPerks, setShowPerks] = useState(true);
  const [perkSel, setPerkSel] = useState<Perk | null>(null);
  const perkPins = useRef<maplibregl.Marker[]>([]);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!onPerk) return;
    fetch("/api/meet/perks")
      .then((r) => (r.ok ? r.json() : { perks: [] }))
      .then((d) => setPerks(d.perks ?? []))
      .catch(() => {});
  }, [onPerk]);

  // perk pins sit under the plan pins and can be hidden with one tap
  useEffect(() => {
    const map = mapRef.current;
    perkPins.current.forEach((m) => m.remove());
    perkPins.current = [];
    if (!map || !ready || !showPerks) return;
    for (const k of perks) {
      if (k.lat == null || k.lng == null) continue;
      const el = document.createElement("button");
      el.type = "button";
      el.setAttribute("aria-label", `Partner perk: ${k.title} at ${k.business.name}`);
      el.innerHTML = GIFT_SVG;
      el.style.cssText =
        "display:grid;place-items:center;width:32px;height:32px;border-radius:12px;border:2px solid #fff;background:linear-gradient(#ffd66b,#f5b52e);box-shadow:0 6px 14px -4px rgba(122,74,0,.55);cursor:pointer;transform:rotate(-6deg)";
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        setSel(null);
        setPerkSel(k);
        map.easeTo({ center: [k.lng!, k.lat!], duration: reduce ? 0 : 400 });
      });
      const m = new maplibregl.Marker({ element: el }).setLngLat([k.lng, k.lat]).addTo(map);
      m.getElement().style.zIndex = "0";
      perkPins.current.push(m);
    }
  }, [perks, ready, showPerks, reduce]);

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
          setPerkSel(null);
          setSel(here);
          map.easeTo({ center: [p.lng, p.lat], duration: reduce ? 0 : 400 });
        });
        const m = new maplibregl.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map);
        m.getElement().style.zIndex = "1";
      });
      map.on("click", () => {
        setSel(null);
        setPerkSel(null);
      });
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
      {onPerk && perks.length > 0 && (
        <button
          onClick={() => {
            setShowPerks((v) => !v);
            setPerkSel(null);
          }}
          aria-pressed={showPerks}
          className={`press absolute left-3 top-3 flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors ${showPerks ? "bg-[#ffe08a] text-[#6b4100]" : "bg-surface text-ink-soft"}`}
          style={{ boxShadow: "var(--shadow-pop)" }}
        >
          <Gift size={14} /> Perks {showPerks ? "on" : "off"}
        </button>
      )}
      <AnimatePresence>
        {perkSel && onPerk && (
          <motion.button
            key={`perk-${perkSel.id}`}
            onClick={() => onPerk(perkSel.id)}
            initial={{ opacity: 0, y: reduce ? 0 : 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : 10, transition: { duration: 0.12 } }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
            className="press absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-3xl bg-surface p-2.5 pr-4 text-left"
            style={{ boxShadow: "var(--shadow-pop)" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={perkSel.photo} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
            <span className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#fff1c7] px-2 py-0.5 text-[11px] font-semibold text-[#7a4a00]">
                <Gift size={11} /> Partner perk
              </span>
              <span className="mt-1 block truncate font-display text-[16px] font-semibold leading-tight text-ink">{perkSel.title}</span>
              <span className="flex items-center gap-1 truncate text-[12.5px] text-ink-soft">
                {perkSel.business.name}
                {perkSel.business.verified && <BadgeCheck size={13} className="shrink-0 text-mint-deep" />}
                {perkSel.km != null && <span className="tnum"> · {perkSel.km} km</span>}
              </span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-ink-faint" />
          </motion.button>
        )}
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
