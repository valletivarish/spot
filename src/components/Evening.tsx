"use client";

import { MapPin, RefreshCw } from "lucide-react";
import type { Evening } from "@/lib/evenings";
import { fmtWhen } from "./DateInvite";

export const placeOf = (e: Evening) => (e.venue ? `Could be at ${e.venue.name}` : e.area ? `Somewhere around ${e.area}` : e.at ? "Somewhere public, near you both" : "Next time you're in the same city");

/** An evening with someone, printed like a ticket. It's what you say yes to in Dating. */
export function EveningTicket({ evening: e, label, onShuffle, tight = false, className = "" }: { evening: Evening; label?: string; onShuffle?: () => void; /** drop the second line on short screens */ tight?: boolean; className?: string }) {
  return (
    <div className={`relative bg-[#fdeee2] text-[#2a1512] ${className}`}>
      {/* the tear line, with a notch bitten out of each side */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-0">
        <span className="absolute -left-2.5 -top-2.5 size-5 rounded-full bg-bg" />
        <span className="absolute -right-2.5 -top-2.5 size-5 rounded-full bg-bg" />
        <span className="absolute inset-x-4 top-0 border-t-2 border-dashed border-[#2a1512]/20" />
      </div>
      <div className="flex min-h-10 items-center justify-between gap-3">
        <p className="min-w-0 truncate text-[13px] font-semibold text-[#9c1f42]">{label ?? (e.at ? fmtWhen(e.at) : "An evening together")}</p>
        {onShuffle && (
          <button onClick={(ev) => { ev.stopPropagation(); onShuffle(); }} onPointerDown={(ev) => ev.stopPropagation()} className="press -mr-2 flex h-10 shrink-0 items-center gap-1.5 rounded-full px-2 text-[13px] font-semibold">
            <RefreshCw size={14} /> Another idea
          </button>
        )}
      </div>
      <p className={`font-display text-[22px] font-semibold leading-[1.12] text-balance ${tight ? "[@media(max-height:700px)]:text-[19px]" : ""}`}>{e.title}</p>
      <p className={`mt-1 text-[14px] leading-snug text-[#2a1512]/80 ${tight ? "[@media(max-height:700px)]:hidden" : ""}`}>{e.line}</p>
      {label && e.at && <p className="mt-2 text-[13px] font-semibold text-[#9c1f42]">{fmtWhen(e.at)}</p>}
      <p className={`${label && e.at ? "mt-0.5" : "mt-2"} ${tight ? "[@media(max-height:700px)]:hidden" : ""} flex items-center gap-1.5 text-[13px] font-semibold`}><MapPin size={14} className="shrink-0" /><span className="truncate">{placeOf(e)}</span></p>
    </div>
  );
}
