"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { dobProblem, type Privacy } from "@/lib/dob";
import { haptic } from "@/lib/haptics";
import { useDialog } from "./useDialog";
import { DobFields, EMPTY_DOB, PrivacyChoice, toDob } from "./DobFields";

/** For people who joined before we asked: one short sheet, once, then it never comes back. */
export function DobGate({ onDone }: { onDone: () => void }) {
  const [dob, setDob] = useState(EMPTY_DOB);
  const [privacy, setPrivacy] = useState<Privacy | "">("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const box = useDialog(() => {}); // mandatory: Escape must not close it

  async function save() {
    setBusy(true);
    setErr("");
    const r = await fetch("/api/me/privacy", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ dob: toDob(dob), privacy }) }).catch(() => null);
    setBusy(false);
    if (r?.ok) {
      haptic("success");
      return onDone();
    }
    haptic("warning");
    setErr((await r?.json().catch(() => null))?.error ?? "Couldn't save. Try again.");
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45">
      <div ref={box} role="dialog" aria-modal="true" aria-label="Your date of birth" className="rise max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[28px] bg-bg px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-6">
        <h2 className="font-display text-[26px] font-semibold leading-tight text-ink">When were you born?</h2>
        <p className="mb-5 mt-1.5 text-[14px] leading-snug text-ink-soft">Spot now works out ages from a date of birth, so nobody can make theirs up as they go.</p>
        <DobFields value={dob} onChange={setDob} />
        <p className="mb-2 mt-5 text-[13px] font-semibold text-ink-soft">Your account</p>
        <PrivacyChoice value={privacy} onChange={setPrivacy} />
        {err && <p role="alert" className="mt-3 text-[13.5px] font-semibold text-rose">{err}</p>}
        <button onClick={save} disabled={busy || !privacy || !!dobProblem(toDob(dob))} className="press mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-mint font-semibold text-white disabled:opacity-40">
          {busy && <Loader2 size={17} className="animate-spin" />} Save
        </button>
      </div>
    </div>
  );
}
