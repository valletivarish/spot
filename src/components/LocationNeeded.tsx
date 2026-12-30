"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { locateText, type LocateCode } from "@/lib/locate";

type Phone = "iphone" | "android" | "computer";
const phone = (): Phone => (/iPhone|iPad|iPod/.test(navigator.userAgent) ? "iphone" : /Android/.test(navigator.userAgent) ? "android" : "computer");

const STEPS: Record<Phone, string[]> = {
  android: ["Tap the icon left of the web address, then Permissions", "Switch Location on, with precise location", "Swipe down from the top and check Location is on", "Come back here and tap Try again"],
  iphone: ["Open Settings, then Privacy & Security, then Location Services", "Switch it on, choose your browser, then While Using the App", "Switch on Precise Location", "Come back here and tap Try again"],
  computer: ["Click the icon left of the web address", "Set Location to Allow", "Check that location is on for your browser in your computer's settings", "Come back here and choose Try again"],
};

/** Why Spot needs your location, how to switch it on, and the button to do it. Used at sign-up and whenever it's off. */
export function LocationNeeded({ code, busy, onTry }: { code: LocateCode | null; busy: boolean; onTry: () => void }) {
  const [device] = useState<Phone>(phone);
  const t = code ? locateText(code) : { title: "Turn on your location", line: "Spot shows you the people, plans and groups around you, so it needs to know where you are." };
  const blocked = code === "denied" || code === "coarse";
  const over = code === "held" || code === "off";
  return (
    <div>
      <div role={code ? "alert" : undefined}>
        <h2 className="font-display text-[28px] font-semibold leading-tight text-ink text-balance">{t.title}</h2>
        <p className="mx-auto mt-2 max-w-[36ch] text-[15px] leading-relaxed text-ink-soft">{t.line}</p>
      </div>
      {blocked && (
        <ol className="mt-5 space-y-3 rounded-[28px] bg-surface p-5 text-left" style={{ boxShadow: "var(--shadow-card)" }}>
          {STEPS[device].map((s, i) => (
            <li key={s} className="flex gap-3 text-[14.5px] leading-snug text-ink"><span className="tnum grid size-6 shrink-0 place-items-center rounded-full bg-mint-soft text-[12.5px] font-semibold text-mint-deep">{i + 1}</span>{s}</li>
          ))}
        </ol>
      )}
      {!over && (
        <button onClick={onTry} disabled={busy} aria-busy={busy} className="press mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-mint text-[16px] font-semibold text-white disabled:opacity-70" style={{ boxShadow: "var(--shadow-mint)" }}>
          {busy ? <><Loader2 size={18} className="animate-spin" /> Finding you</> : code ? "Try again" : "Turn on location"}
        </button>
      )}
      {!code && <p className="mt-4 text-[13px] leading-snug text-ink-soft">Others only see your area, never your exact spot.</p>}
    </div>
  );
}
