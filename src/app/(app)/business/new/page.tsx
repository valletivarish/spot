"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Store } from "lucide-react";
import { apiPost } from "@/lib/client";
import { useLocation } from "@/components/app/LocationContext";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const inputCls = "w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold text-ink outline-none focus:border-coral";

export default function NewBusiness() {
  const router = useRouter();
  const { loc } = useLocation();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [neighborhood, setNeighborhood] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    if (!name.trim() || !category) { setErr("Add a name and pick a category"); return; }
    setBusy(true); setErr(null);
    try {
      const r = await apiPost<{ id: string }>("/api/businesses", {
        name, category, neighborhood: neighborhood || loc?.area || loc?.city,
      });
      router.push(`/business/${r.id}`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <button onClick={() => router.back()} className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></button>
        <span className="flex items-center gap-2 font-display text-lg font-extrabold text-ink"><Store size={18} className="text-coral" /> List your business</span>
      </header>

      <div className="space-y-5 px-4 pt-4">
        <p className="text-sm text-ink-soft">Put your spot on the map for nearby communities. You can pick a paid plan to get promoted after it&apos;s listed.</p>

        <div>
          <label className="text-sm font-bold text-ink">Business name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Play Arena, Madhapur" className={cn(inputCls, "mt-1.5")} />
        </div>

        <div>
          <label className="text-sm font-bold text-ink">Category</label>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {DEFAULT_CATEGORIES.map((c) => (
              <button key={c.id} onClick={() => setCategory(c.id)}
                className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold", category === c.id ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
                <CategoryIcon id={c.id} size={14} />{c.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-sm font-bold text-ink">Area</label>
          <input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} placeholder={loc?.area || loc?.city || "Neighbourhood"} className={cn(inputCls, "mt-1.5")} />
        </div>

        {err && <p className="text-sm font-semibold text-coral-ink">{err}</p>}
        <Button block size="lg" disabled={busy || !name.trim() || !category} onClick={submit}>
          {busy ? <Loader2 className="animate-spin" size={20} /> : "List my business"}
        </Button>
      </div>
    </div>
  );
}
