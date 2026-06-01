"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { MapPin, Navigation, X, Loader2 } from "lucide-react";
import { apiPost } from "@/lib/client";
import { Button } from "@/components/ui/Button";

export type Loc = { lng: number; lat: number; area: string; city: string; manual?: boolean };
type Status = "idle" | "detecting" | "ok" | "denied";

const Ctx = createContext<{
  loc: Loc | null;
  status: Status;
  open: boolean;
  setOpen: (b: boolean) => void;
  redetect: () => void;
  setManual: (area: string, city: string) => void;
}>({ loc: null, status: "idle", open: false, setOpen: () => {}, redetect: () => {}, setManual: () => {} });

export const useLocation = () => useContext(Ctx);

export function LocationProvider({ initial, children }: { initial?: Partial<Loc>; children: React.ReactNode }) {
  const [loc, setLoc] = useState<Loc | null>(
    initial?.area || initial?.city ? { lng: 0, lat: 0, area: initial.area ?? "", city: initial.city ?? "" } : null
  );
  const [status, setStatus] = useState<Status>("idle");
  const [open, setOpen] = useState(false);

  const persist = (next: Loc) => {
    setLoc(next);
    try { localStorage.setItem("spot-loc", JSON.stringify(next)); } catch { /* ignore */ }
    if (next.lng || next.lat || next.city) apiPost("/api/me/location", next).catch(() => {});
  };

  const detect = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) { setStatus("denied"); return; }
    setStatus("detecting");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lng = pos.coords.longitude;
        const lat = pos.coords.latitude;
        let area = "", city = "";
        try {
          // OpenStreetMap has the richest neighbourhood data for Indian cities (runs in the browser).
          try {
            const j = await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`, { headers: { Accept: "application/json" } })).json();
            const a = j.address || {};
            const clean = (v?: string) => (v ? v.replace(/\s+mandal$/i, "").trim() : "");
            area = clean(a.neighbourhood || a.quarter || a.residential || a.hamlet || a.suburb || a.city_district || a.village);
            city = a.city || a.town || a.municipality || a.state_district || a.county || "";
          } catch { /* fall through to fallback */ }
          if (!area) {
            const j = await (await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`)).json();
            area = j.locality || j.city || j.principalSubdivision || "";
            city = city || j.city || j.principalSubdivision || j.countryName || "";
          }
        } catch { /* keep coords */ }
        const next: Loc = { lng, lat, area, city, manual: false };
        setStatus("ok");
        persist(next);
      },
      () => setStatus("denied"),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restore last-known instantly. Auto-detect on app open (Zomato-style) ONLY if the
  // user hasn't manually pinned a location — a manual choice always wins and persists.
  useEffect(() => {
    let saved: Loc | null = null;
    try {
      const s = localStorage.getItem("spot-loc");
      if (s) { saved = JSON.parse(s); if (saved) setLoc(saved); }
    } catch { /* ignore */ }
    if (!saved?.manual) detect();
    else setStatus("ok");
  }, [detect]);

  const setManual = (area: string, city: string) => {
    persist({ lng: loc?.lng ?? 0, lat: loc?.lat ?? 0, area, city, manual: true });
    setStatus("ok");
    setOpen(false);
  };

  return (
    <Ctx.Provider value={{ loc, status, open, setOpen, redetect: detect, setManual }}>
      {children}
      {open && <LocationSheet />}
    </Ctx.Provider>
  );
}

function LocationSheet() {
  const { loc, status, setOpen, redetect, setManual } = useLocation();
  const [area, setArea] = useState(loc?.area ?? "");
  const [city, setCity] = useState(loc?.city ?? "");

  useEffect(() => { setArea(loc?.area ?? ""); setCity(loc?.city ?? ""); }, [loc]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog">
      <button aria-label="Close" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
      <div className="relative z-10 w-full max-w-[480px] rounded-t-3xl bg-paper p-5 pb-8 safe-bottom">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" />
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-ink">Your location</h2>
          <button onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-full bg-surface-2 text-ink-soft"><X size={16} /></button>
        </div>

        <button onClick={redetect}
          className="flex w-full items-center gap-3 rounded-2xl border border-coral/40 bg-coral-soft/50 px-4 py-3 text-left">
          <span className="grid size-9 place-items-center rounded-full bg-coral text-white">
            {status === "detecting" ? <Loader2 size={16} className="animate-spin" /> : <Navigation size={16} />}
          </span>
          <div>
            <p className="text-sm font-bold text-coral-ink">Use my current location</p>
            <p className="text-xs text-ink-soft">{status === "detecting" ? "Detecting…" : status === "denied" ? "Permission blocked — type below" : "Auto-detect via GPS"}</p>
          </div>
        </button>

        <p className="mt-4 mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-faint">Or set it manually</p>
        <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Area / locality"
          className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold text-ink outline-none focus:border-coral" />
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City"
          className="mt-2 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold text-ink outline-none focus:border-coral" />
        <Button block size="lg" className="mt-4" disabled={!area && !city} onClick={() => setManual(area, city)}>
          <MapPin size={16} /> Set location
        </Button>
      </div>
    </div>
  );
}
