"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Sparkles, X } from "lucide-react";
import { FOUNDING_LIMIT, inviteText, type CityPulse } from "@/lib/cityLaunch";
import { whatsappHref } from "@/lib/share";
import { haptic } from "@/lib/haptics";

const HIDDEN = "spot_city_launch_hidden";
const HIDE_DAYS = 7;

/**
 * A city that's just starting shouldn't feel empty: say so honestly, make the first hundred
 * founding members, and hand them the two things that grow it: a first plan and an invite.
 */
export function CityLaunch() {
  const [p, setP] = useState<CityPulse | null>(null);

  useEffect(() => {
    const until = Number(localStorage.getItem(HIDDEN) ?? 0);
    if (until > Date.now()) return;
    fetch("/api/meet/city")
      .then((r) => r.json())
      .then((d: CityPulse) => d?.city && d.starting && setP(d))
      .catch(() => {});
  }, []);

  if (!p) return null;
  const share = whatsappHref(inviteText(p.city, `${location.origin}/welcome`));
  const toFounding = Math.min(p.people, FOUNDING_LIMIT);

  return (
    <section aria-label={`Spot in ${p.city}`} className="rise mx-4 mt-5 overflow-hidden rounded-[28px] bg-hero p-5 text-white">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-wide text-white/60">Spot in {p.city}</p>
          <h2 className="mt-1 font-display text-[23px] font-semibold leading-tight">
            {p.founding ? `You're one of the first in ${p.city}` : `Spot is just starting in ${p.city}`}
          </h2>
        </div>
        <button
          aria-label="Hide for a week"
          onClick={() => {
            haptic("tick");
            localStorage.setItem(HIDDEN, String(Date.now() + HIDE_DAYS * 864e5));
            setP(null);
          }}
          className="press -mr-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-white/60"
        >
          <X size={17} />
        </button>
      </div>

      {p.founding && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#f5b52e] px-3 py-1 text-[12.5px] font-semibold text-[#3d2600]">
          <Sparkles size={13} /> Founding member · #{p.rank}
        </p>
      )}
      <p className="mt-3 text-[14px] leading-snug text-white/75">
        <span className="tnum font-semibold text-white">{p.people}</span> {p.people === 1 ? "person" : "people"} here so far,{" "}
        <span className="tnum font-semibold text-white">{p.plansSoon}</span> {p.plansSoon === 1 ? "plan" : "plans"} in the next two weeks. The first plans set the tone.
      </p>
      {p.people < FOUNDING_LIMIT && (
        <div className="mt-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-mint" style={{ width: `${(toFounding / FOUNDING_LIMIT) * 100}%` }} />
          </div>
          <p className="tnum mt-1.5 text-[12px] text-white/60">
            {toFounding} of the first {FOUNDING_LIMIT} founding members
          </p>
        </div>
      )}
      <div className="mt-4 flex gap-2">
        <Link href="/meet/create" className="press flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-mint text-[14px] font-semibold text-white">
          <Plus size={16} /> {p.plansSoon ? "Start a plan" : "Start the first plan"}
        </Link>
        <a
          href={share}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => haptic("tap")}
          className="press flex h-11 flex-1 items-center justify-center rounded-full bg-white/12 text-[14px] font-semibold text-white"
        >
          Invite on WhatsApp
        </a>
      </div>
    </section>
  );
}
