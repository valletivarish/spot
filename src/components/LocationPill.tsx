"use client";

import { useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import { locateMe } from "@/lib/locate";
import { useProfile } from "@/app/meet/profile";

/** The city you're in, from your location. Tap to check again after you've moved. */
export function LocationPill() {
  const { profile } = useProfile();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  function again() {
    setBusy(true);
    setErr("");
    locateMe()
      .then((at) => (at.city !== profile?.city || at.neighborhood !== profile?.neighborhood ? window.location.reload() : setBusy(false)))
      .catch((e: Error) => {
        setErr(e.message);
        setBusy(false);
      });
  }

  return (
    <span className="relative shrink-0">
      <button onClick={again} disabled={busy} aria-busy={busy} aria-label={profile?.city ? `You're in ${profile.city}. Check again` : "Find my location"}
        className="press inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[13px] font-semibold text-ink" style={{ boxShadow: "var(--shadow-card)" }}>
        {busy ? <Loader2 size={14} className="shrink-0 animate-spin text-mint-deep" /> : <MapPin size={14} className="shrink-0 text-mint-deep" />}
        <span className="max-w-[34vw] truncate">{profile?.city || "Finding you"}</span>
      </button>
      {err && (
        <span role="alert" className="absolute right-0 top-full z-20 mt-1.5 w-56 rounded-2xl bg-ink px-3 py-2 text-[12.5px] font-medium leading-snug text-bg" style={{ boxShadow: "var(--shadow-pop)" }}>
          {err}
        </span>
      )}
    </span>
  );
}
