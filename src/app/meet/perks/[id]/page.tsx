"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, Gift, Loader2, MapPin, Navigation } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import { haptic } from "@/lib/haptics";
import { RetryCard } from "@/components/RetryCard";
import type { Perk } from "@/lib/perks";

/** A sponsor's perk: what it is, where, and your code to show at the counter. */
export default function PerkPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [perk, setPerk] = useState<Perk | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [gone, setGone] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    fetch(`/api/meet/perks/${id}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (r.status === 404) return setGone(d.error ?? "This perk has ended");
        if (!r.ok) return setFailed(true);
        setPerk(d.perk);
        setCode(d.code);
      })
      .catch(() => setFailed(true));
  }, [id]);
  useEffect(() => load(), [load]);

  async function getCode() {
    if (busy) return;
    setBusy(true);
    setErr("");
    const r = await fetch(`/api/meet/perks/${id}`, { method: "POST" }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok) {
      haptic("warning");
      return setErr(d?.error ?? "Couldn't get a code. Try again");
    }
    haptic("success");
    setCode(d.code);
  }

  const maps = perk && perk.lat != null ? `https://www.google.com/maps/search/?api=1&query=${perk.lat},${perk.lng}` : null;
  const until = perk ? new Date(perk.validTo).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "";

  const codeCard = code && (
    <div className="mt-6 rounded-3xl border-2 border-dashed border-[#f5b52e] bg-[#fffaf0] p-5 text-center">
      <p className="text-[13px] font-semibold text-[#7a4a00]">Show this at the counter</p>
      <p className="tnum mt-2 font-display text-[40px] font-semibold tracking-[0.2em] text-ink">{code}</p>
      <p className="mt-1 text-[12.5px] text-ink-faint">One per person. Staff confirm it on their side.</p>
    </div>
  );

  return (
    <div className="pb-10">
      <div className={`relative overflow-hidden ${gone && !perk ? "h-[120px]" : "h-[38vh] min-h-[260px] bg-surface-2"}`}>
        {perk && (
          // eslint-disable-next-line @next/next/no-img-element
          <img loading="lazy" decoding="async" src={perk.photo} alt="" className="absolute inset-0 size-full object-cover" />
        )}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-bg via-bg/70 to-transparent" />
        <button onClick={() => router.back()} aria-label="Back" className="press absolute left-4 top-3 grid size-10 place-items-center rounded-full bg-black/25 text-white backdrop-blur-md">
          <ArrowLeft size={19} />
        </button>
      </div>
      <div className="relative -mt-14 px-4">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#fff1c7] px-2.5 py-1 text-[12px] font-semibold text-[#7a4a00]">
          <Gift size={13} /> Partner perk · Sponsored
        </span>
        {failed && !perk && !code && <RetryCard title="Couldn't load this perk" className="mt-4" onRetry={() => { setFailed(false); load(); }} />}
        {!perk && !gone && !code && !failed && (
          <div role="status" aria-label="Loading perk" className="mt-3 space-y-2">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        )}
        {/* a code you already have stays on screen, even if the perk itself is gone */}
        {!perk && codeCard}
        {gone && !perk && !code && (
          <>
            <h1 className="mt-3 font-display text-[26px] font-semibold leading-tight text-ink">{gone}</h1>
            <p className="mt-1.5 text-[14.5px] text-ink-soft">The offer is over, but there are more near you.</p>
            <Link href="/meet/spotlight" className="press mt-5 flex h-12 items-center justify-center rounded-full bg-mint text-[15px] font-semibold text-white">See perks near you</Link>
          </>
        )}
        {perk && (
          <>
            <h1 className="mt-2 font-display text-[28px] font-semibold leading-tight text-ink">{perk.title}</h1>
            <p className="mt-1.5 flex items-center gap-1.5 text-[14px] text-ink-soft">
              {perk.business.name}
              {perk.business.verified && <BadgeCheck size={15} className="text-mint-deep" aria-label="Verified business" />}
            </p>
            {perk.deal && <p className="mt-4 text-[15px] leading-relaxed text-ink">{perk.deal}</p>}
            <p className="mt-3 flex items-center gap-1.5 text-[13px] text-ink-faint">
              <MapPin size={14} /> {perk.neighborhood}
              {perk.km != null && <span className="tnum"> · {perk.km} km from you</span>} · until {until}
            </p>

            {code ? (
              codeCard
            ) : (
              <button onClick={getCode} disabled={busy} className="press mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#f5b52e] py-3.5 text-[16px] font-semibold text-[#3d2600]">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <Gift size={18} />} Get my code
              </button>
            )}
            {err && <p role="alert" className="mt-2 text-center text-[13px] font-semibold text-rose">{err}</p>}
            {maps && (
              <a href={maps} target="_blank" rel="noopener noreferrer" className="press mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface text-[15px] font-semibold text-ink">
                <Navigation size={16} /> Directions
              </a>
            )}
            {!code && perk.left != null && perk.left > 0 && perk.left <= 20 && <p className="mt-3 text-center text-[12.5px] font-semibold text-rose">Only {perk.left} codes left</p>}
          </>
        )}
      </div>
    </div>
  );
}
