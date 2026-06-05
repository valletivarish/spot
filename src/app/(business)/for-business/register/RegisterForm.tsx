"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Loader2, MapPin, Check,
  Utensils, Coffee, Beer, ChefHat, Croissant, Sandwich, Wine, Cookie, CupSoda, IceCream, Truck,
  Dumbbell, Scissors, ShoppingBag, Stethoscope, Store,
} from "lucide-react";
import { apiPost } from "@/lib/client";
import { BUSINESS_CATEGORIES, type BusinessGroup } from "@/lib/marketing";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof Store> = {
  Utensils, Coffee, Beer, ChefHat, Croissant, Sandwich, Wine, Cookie, CupSoda, IceCream, Truck,
  Dumbbell, Scissors, ShoppingBag, Stethoscope, Store,
};
const GROUPS: { id: BusinessGroup; label: string }[] = [
  { id: "food", label: "Food & drink" },
  { id: "local", label: "Other local business" },
];
const inputCls = "mt-1.5 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral";

export function RegisterForm({ defaultNeighborhood, defaultCity }: { defaultNeighborhood: string; defaultCity: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [bizType, setBizType] = useState<string | null>(null);
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [neighborhood, setNeighborhood] = useState(defaultNeighborhood);
  const [city, setCity] = useState(defaultCity);
  const [address, setAddress] = useState("");
  const [gstin, setGstin] = useState("");
  const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function pinLocation() {
    if (!navigator.geolocation) { setErr("Location is not available on this device"); return; }
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setGeo({ lat: p.coords.latitude, lng: p.coords.longitude }); setGeoBusy(false); },
      () => { setErr("Could not get your location, you can add the address instead"); setGeoBusy(false); },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function submit() {
    if (!name.trim()) { setErr("Add your business name"); return; }
    if (!bizType) { setErr("Pick your business type"); return; }
    if (!contactName.trim()) { setErr("Add a contact name"); return; }
    if (!contactPhone.trim()) { setErr("Add a contact phone number"); return; }
    setBusy(true); setErr(null);
    try {
      const r = await apiPost<{ id: string }>("/api/businesses", {
        name, bizType, contactName, contactPhone, neighborhood, city, address, gstin,
        lat: geo?.lat, lng: geo?.lng,
      });
      router.push(`/for-business/status/${r.id}`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <Link href="/for-business" className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></Link>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">Spot for Business</p>
          <h1 className="font-display text-lg font-extrabold text-ink">Register your business</h1>
        </div>
      </header>

      <div className="space-y-5 px-4 pt-4">
        <p className="text-sm text-ink-soft">Tell us about your spot. Our team reviews every business before it goes live, so diners only ever see real, verified places.</p>

        <div>
          <label className="text-sm font-bold text-ink">Business name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sunrise Café, Sitaphalmandi" className={cn(inputCls, "font-semibold")} />
        </div>

        <div>
          <label className="text-sm font-bold text-ink">Business type</label>
          {GROUPS.map((g) => (
            <div key={g.id} className="mt-2">
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-ink-faint">{g.label}</p>
              <div className="flex flex-wrap gap-2">
                {BUSINESS_CATEGORIES.filter((c) => c.group === g.id).map((c) => {
                  const Icon = ICONS[c.icon] ?? Store;
                  const on = bizType === c.id;
                  return (
                    <button key={c.id} type="button" onClick={() => setBizType(c.id)}
                      className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold", on ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
                      <Icon size={14} /> {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-bold text-ink">Contact name</label>
            <input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Owner / manager" className={inputCls} />
          </div>
          <div>
            <label className="text-sm font-bold text-ink">Contact phone</label>
            <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} inputMode="tel" placeholder="10-digit mobile" className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-bold text-ink">Area</label>
            <input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} placeholder="Neighbourhood" className={inputCls} />
          </div>
          <div>
            <label className="text-sm font-bold text-ink">City</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className={inputCls} />
          </div>
        </div>

        <div>
          <label className="text-sm font-bold text-ink">Address <span className="font-normal text-ink-faint">(optional)</span></label>
          <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={2} placeholder="Shop no, street, landmark" className={cn(inputCls, "resize-none")} />
          <button type="button" onClick={pinLocation} disabled={geoBusy}
            className={cn("mt-2 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold", geo ? "border-green/40 bg-green-soft text-green-ink" : "border-line-strong text-ink-soft")}>
            {geoBusy ? <Loader2 size={13} className="animate-spin" /> : geo ? <Check size={13} /> : <MapPin size={13} />}
            {geo ? "Location pinned" : "Pin exact location"}
          </button>
        </div>

        <div>
          <label className="text-sm font-bold text-ink">GSTIN <span className="font-normal text-ink-faint">(optional)</span></label>
          <input value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} placeholder="15-character GST number" className={cn(inputCls, "font-mono uppercase")} />
          <p className="mt-1 text-xs text-ink-faint">Not needed for small businesses below the GST threshold.</p>
        </div>

        {err && <p className="text-sm font-semibold text-coral-ink">{err}</p>}
        <Button block size="lg" disabled={busy} onClick={submit}>
          {busy ? <Loader2 className="animate-spin" size={20} /> : "Submit for review"}
        </Button>
        <p className="text-center text-xs text-ink-faint">You will be able to set up campaigns once your business is approved.</p>
      </div>
    </div>
  );
}
