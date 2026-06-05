"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { X, Search, Navigation, MapPin, Check, Loader2 } from "lucide-react";

const STYLE = {
  version: 8 as const,
  sources: {
    carto: {
      type: "raster" as const,
      tiles: [
        "https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
        "https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
        "https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png",
      ],
      tileSize: 256,
      attribution: "© OpenStreetMap © CARTO",
    },
  },
  layers: [{ id: "carto", type: "raster" as const, source: "carto" }],
};

export type PickedLocation = { name: string; lat: number; lng: number; venueId?: string };
type Venue = { id: string; name: string; neighborhood: string; lng?: number; lat?: number };

export function LocationPicker({
  open,
  onClose,
  onPick,
  initial,
  venues,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (loc: PickedLocation) => void;
  initial: { lat: number; lng: number; name?: string };
  venues?: Venue[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [q, setQ] = useState("");
  const [name, setName] = useState(initial.name ?? "");
  const [venueId, setVenueId] = useState<string | undefined>(undefined);
  const center = useRef<{ lat: number; lng: number }>({ lat: initial.lat, lng: initial.lng });
  const [resolving, setResolving] = useState(false);

  useEffect(() => {
    if (!open || !ref.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: ref.current,
      style: STYLE,
      center: [initial.lng, initial.lat],
      zoom: 14,
      attributionControl: false,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("moveend", () => {
      const c = map.getCenter();
      center.current = { lat: c.lat, lng: c.lng };
      void reverseGeocode(c.lat, c.lng);
    });
    mapRef.current = map;
    setTimeout(() => map.resize(), 60);
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function reverseGeocode(lat: number, lng: number) {
    if (venueId) return; // a chosen venue keeps its name
    setResolving(true);
    try {
      const j = await (
        await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`)
      ).json();
      const info = j.localityInfo || {};
      const hood = (info.informative || []).find(
        (e: { name?: string; description?: string }) =>
          e?.name && /neighbourhood|neighborhood|suburb|quarter|residential|village/i.test(e.description || "")
      )?.name;
      setName(hood || j.locality || j.city || "Pinned location");
    } catch {
      /* keep current */
    } finally {
      setResolving(false);
    }
  }

  function flyTo(lat: number, lng: number) {
    center.current = { lat, lng };
    mapRef.current?.flyTo({ center: [lng, lat], zoom: 15 });
  }

  function pickVenue(v: Venue) {
    setVenueId(v.id);
    setName(v.name);
    setQ("");
    if (v.lng != null && v.lat != null) flyTo(v.lat, v.lng);
  }

  function useMyLocation() {
    if (!navigator.geolocation) return;
    setVenueId(undefined);
    navigator.geolocation.getCurrentPosition((p) => flyTo(p.coords.latitude, p.coords.longitude));
  }

  const filtered = (venues || [])
    .filter((v) => `${v.name} ${v.neighborhood}`.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 6);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center" role="dialog">
      <button aria-label="Close" className="absolute inset-0 bg-black/55" onClick={onClose} />
      <div className="relative z-10 flex h-[88vh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-3xl bg-paper">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-display text-lg font-extrabold text-ink">Set location</h2>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-full bg-surface-2 text-ink-soft">
            <X size={16} />
          </button>
        </div>

        <div className="px-4 py-2.5">
          <div className="flex items-center gap-2 rounded-2xl border border-line-strong bg-surface px-3.5 py-2.5 focus-within:border-coral">
            <Search size={18} className="shrink-0 text-ink-faint" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search a venue or area"
              className="flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-faint"
            />
          </div>
          {q && filtered.length > 0 && (
            <div className="mt-1.5 overflow-hidden rounded-2xl border border-line bg-surface">
              {filtered.map((v) => (
                <button
                  key={v.id}
                  onClick={() => pickVenue(v)}
                  className="flex w-full items-center gap-2 border-b border-line px-3 py-2.5 text-left last:border-0 hover:bg-surface-2"
                >
                  <MapPin size={15} className="shrink-0 text-coral" />
                  <span className="text-sm font-semibold text-ink">{v.name}</span>
                  <span className="ml-auto text-xs text-ink-faint">{v.neighborhood}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative flex-1">
          <div ref={ref} className="absolute inset-0" />
          {/* fixed centre pin, drag the map under it to place */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-full">
            <MapPin size={40} className="text-coral drop-shadow-[0_4px_8px_rgba(0,0,0,0.3)]" fill="#FF5A3C" stroke="#fff" strokeWidth={2} />
          </div>
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-0 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/55" />
          <button
            onClick={useMyLocation}
            className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 rounded-full bg-surface px-3 py-2 text-sm font-bold text-ink shadow-[var(--shadow-md)]"
          >
            <Navigation size={15} className="text-coral" /> My location
          </button>
          <p className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-full bg-ink/75 px-3 py-1.5 text-xs font-semibold text-paper">
            Drag the map to move the pin
          </p>
        </div>

        <div className="border-t border-line p-4 safe-bottom">
          <label className="text-xs font-bold uppercase tracking-wide text-ink-faint">Place name</label>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setVenueId(undefined);
            }}
            placeholder="Name this location"
            className="mt-1 w-full rounded-2xl border border-line-strong bg-surface px-3.5 py-2.5 font-semibold text-ink outline-none focus:border-coral"
          />
          <button
            onClick={() => onPick({ name: name || "Pinned location", lat: center.current.lat, lng: center.current.lng, venueId })}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-coral py-3.5 font-bold text-white"
          >
            {resolving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} Use this location
          </button>
        </div>
      </div>
    </div>
  );
}
