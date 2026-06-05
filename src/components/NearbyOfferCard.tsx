"use client";

import { useState } from "react";
import useSWR from "swr";
import { Ticket, X, Loader2 } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { useLocation } from "@/components/app/LocationContext";
import { Button } from "@/components/ui/Button";

type Offer = { id: string; businessName: string; title: string; deal: string; neighborhood: string; distanceKm?: number; perRedemption: number };
const SKEY = "spot-offer-dismissed";

// One dismissible, interest-matched "Nearby offer" card in the Feed (per the monetization model).
export function NearbyOfferCard() {
  const { loc } = useLocation();
  const geo = loc?.lng ? `?lng=${loc.lng}&lat=${loc.lat}&city=${encodeURIComponent(loc.city ?? "")}` : "";
  const { data } = useSWR<{ offers: Offer[]; enabled: boolean }>(`/api/offers${geo}`, fetcher);
  const [dismissed, setDismissed] = useState(() => { try { return sessionStorage.getItem(SKEY) === "1"; } catch { return false; } });
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const offer = data?.offers?.[0];
  if (!offer || dismissed) return null;

  function dismiss() { try { sessionStorage.setItem(SKEY, "1"); } catch { /* ignore */ } setDismissed(true); }
  async function get() {
    if (!offer) return;
    setBusy(true);
    try { const r = await apiPost<{ code: string }>(`/api/offers/${offer.id}/claim`); setCode(r.code); }
    catch { /* ignore */ } finally { setBusy(false); }
  }

  return (
    <section className="px-4 pt-3">
      <div className="relative overflow-hidden rounded-2xl border border-coral/30 bg-coral-soft/40 p-4">
        <button onClick={dismiss} aria-label="Dismiss" className="absolute right-2 top-2 grid size-7 place-items-center rounded-full text-ink-faint hover:text-ink"><X size={15} /></button>
        <p className="text-[11px] font-bold uppercase tracking-wide text-coral-ink">Nearby offer</p>
        <p className="mt-1 flex items-center gap-1.5 pr-6 font-display text-base font-bold text-ink"><Ticket size={16} className="shrink-0 text-coral" /> {offer.title}</p>
        <p className="mt-0.5 text-sm text-ink-soft">{offer.deal}</p>
        <p className="mt-1 text-xs text-ink-faint">{offer.businessName} · {offer.neighborhood}{offer.distanceKm != null ? ` · ${offer.distanceKm.toFixed(1)} km` : ""}</p>
        <Button size="sm" className="mt-3" disabled={busy} onClick={get}>{busy ? <Loader2 className="animate-spin" size={14} /> : "Get offer"}</Button>
      </div>

      {code && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-6" role="dialog">
          <button aria-label="Close" className="absolute inset-0 bg-black/60" onClick={() => setCode(null)} />
          <div className="relative z-10 w-full max-w-[320px] rounded-3xl border border-line bg-paper p-6 text-center">
            <p className="text-sm font-semibold text-ink-soft">Show this at the counter</p>
            <p className="my-3 font-mono text-4xl font-extrabold tracking-[0.3em] text-coral">{code}</p>
            <p className="text-xs text-ink-faint">One-time code. Staff confirms it to apply your offer. You pay nothing to Spot.</p>
            <Button block className="mt-4" onClick={() => setCode(null)}>Done</Button>
          </div>
        </div>
      )}
    </section>
  );
}
