"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { TALKS, VERDICTS, hasVerdict, talkOf, type TalkId, type VerdictId } from "@/lib/adda";
import { haptic } from "@/lib/haptics";
import { useDialog } from "@/components/useDialog";

const chip = (on: boolean) => `press min-h-10 shrink-0 rounded-full px-4 text-[13.5px] font-semibold transition-colors ${on ? "bg-ink text-bg" : "bg-surface-2 text-ink-soft"}`;

/** Say what you think of a film, a match, an app or a song. No photo here on purpose: posters and stills belong to their makers. */
export function TalkComposer({ start = "film", isPrivate, onClose, onPosted }: { start?: TalkId; isPrivate?: boolean; onClose: () => void; onPosted: () => void }) {
  const [kind, setKind] = useState<TalkId>(start);
  const [about, setAbout] = useState("");
  const [verdict, setVerdict] = useState<VerdictId | null>(null);
  const [text, setText] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const box = useDialog(onClose);
  const t = talkOf(kind)!;
  const can = about.trim().length > 1 && !!text.trim() && !busy;

  async function post() {
    if (!can) return;
    setBusy(true);
    setErr("");
    const r = await fetch("/api/meet/feed", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: text.trim(), talk: { kind, about, ...(verdict ? { verdict } : {}), spoiler } }),
    }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok) {
      haptic("warning");
      return setErr(d?.error ?? "Couldn't post. Try again.");
    }
    haptic("success");
    onPosted();
  }

  const input = "w-full rounded-2xl border border-line-strong bg-bg-2 px-4 py-3 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-mint";
  return (
    <>
      <motion.div className="fixed inset-0 z-50 bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label="Say what you think"
        className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[90dvh] max-w-[440px] overflow-y-auto rounded-t-[28px] bg-surface px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2.5"
        style={{ boxShadow: "var(--shadow-pop)" }}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%", transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
        transition={{ type: "spring", stiffness: 380, damping: 38 }}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" />
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[24px] font-semibold text-ink">Say what you think</h2>
          <button onClick={onClose} aria-label="Close" className="press grid size-10 place-items-center rounded-full text-ink-soft"><X size={20} /></button>
        </div>

        <div className="no-bar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label="What it's about">
          {TALKS.map((x) => (
            <button key={x.id} role="radio" aria-checked={kind === x.id} onClick={() => { haptic("tick"); setKind(x.id); if (!hasVerdict(x.id)) setVerdict(null); }} className={chip(kind === x.id)}>{x.label}</button>
          ))}
        </div>

        <input value={about} onChange={(e) => setAbout(e.target.value)} maxLength={60} placeholder={t.about} aria-label={t.about} className={`${input} mt-4`} />
        {hasVerdict(kind) && (
          <div className="mt-3 flex gap-2" role="group" aria-label="Your verdict">
            {VERDICTS.map((v) => (
              <button key={v.id} aria-pressed={verdict === v.id} onClick={() => { haptic("tick"); setVerdict(verdict === v.id ? null : v.id); }} className={`${chip(verdict === v.id)} flex-1 px-2!`}>{v.label}</button>
            ))}
          </div>
        )}
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={600} rows={4} placeholder={t.hint} aria-label="What you think" className={`${input} mt-3 resize-none`} />

        {kind === "film" && (
          <button role="switch" aria-checked={spoiler} onClick={() => { haptic("tick"); setSpoiler(!spoiler); }} className="press mt-2 flex min-h-12 w-full items-center justify-between gap-3 px-1 text-left text-[14.5px] font-medium text-ink">
            Cover it, there are spoilers
            <span aria-hidden className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${spoiler ? "bg-mint" : "bg-line-strong"}`}><span className={`absolute left-0.5 top-0.5 size-6 rounded-full bg-white transition-transform ${spoiler ? "translate-x-5" : ""}`} /></span>
          </button>
        )}
        <p className="mt-1 px-1 text-[12.5px] text-ink-soft">{isPrivate ? "Friends and followers will see this." : "People near you will see this."} Use your own words, not lines or lyrics from the film.</p>
        {err && <p role="alert" className="mt-2 px-1 text-[13px] text-rose">{err}</p>}
        <button onClick={post} disabled={!can} className="press mt-3 h-12 w-full rounded-full bg-mint text-[15px] font-semibold text-white transition-opacity disabled:opacity-40">{busy ? "Posting" : "Post"}</button>
      </motion.div>
    </>
  );
}
