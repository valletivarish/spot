"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { ImagePlus, X } from "lucide-react";
import { fileToResizedDataUrl } from "@/lib/img";
import { haptic } from "@/lib/haptics";
import { useDialog } from "@/components/useDialog";
import { AudiencePicker } from "@/components/AudiencePicker";
import { ANYONE, type Audience } from "@/lib/audienceText";
import { MOMENTS, type MomentId } from "@/lib/moments";

/** "Share your day": pick the part of your day, add a photo and a line, post to people nearby. */
export function Composer({ me, onClose, onPosted }: { me: { photo: string; name: string; isPrivate?: boolean } | null; onClose: () => void; onPosted: () => void }) {
  const [moment, setMoment] = useState<MomentId | null>(null);
  const [text, setText] = useState("");
  const [image, setImage] = useState("");
  const [story, setStory] = useState(false);
  const [audience, setAudience] = useState<Audience>(me?.isPrivate ? { ...ANYONE, who: "followers" } : ANYONE);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const box = useDialog(onClose);
  const file = useRef<HTMLInputElement>(null);
  const can = (!!text.trim() || !!image) && !busy;

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      setImage(await fileToResizedDataUrl(f));
    } catch {
      setErr("That photo could not be read. Try another one.");
    }
  }

  async function post() {
    if (!can) return;
    setBusy(true);
    setErr("");
    const r = await fetch("/api/meet/feed", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: text.trim(), image, moment, ...(story ? { storyOnly: true } : { audience }) }),
    }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok) {
      haptic("warning");
      setErr(d?.error ?? "Could not post. Try again.");
      return;
    }
    haptic("success");
    onPosted();
  }

  return (
    <>
      <motion.div className="fixed inset-0 z-50 bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label="Share your day"
        className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[90dvh] max-w-[440px] overflow-y-auto rounded-t-[28px] bg-surface px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2.5"
        style={{ boxShadow: "var(--shadow-pop)" }}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%", transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
        transition={{ type: "spring", stiffness: 380, damping: 38 }}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" />
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[24px] font-semibold text-ink">Share your day</h2>
          <button onClick={onClose} aria-label="Close" className="press grid size-9 place-items-center rounded-full text-ink-soft">
            <X size={20} />
          </button>
        </div>

        <div className="no-bar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label="Part of your day">
          {MOMENTS.map((m) => (
            <button
              key={m.id}
              role="radio"
              aria-checked={moment === m.id}
              onClick={() => {
                haptic("tick");
                setMoment(moment === m.id ? null : m.id);
              }}
              className={`press shrink-0 rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${moment === m.id ? "bg-mint text-white" : "bg-surface-2 text-ink-soft"}`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex gap-3">
          {me && <img src={me.photo} alt="" className="size-9 shrink-0 rounded-full object-cover" />}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={600}
            rows={3}
            placeholder="What does your day look like?"
            aria-label="Caption"
            className="min-w-0 flex-1 resize-none bg-transparent pt-1.5 text-[16px] leading-snug text-ink outline-none placeholder:text-ink-faint"
          />
        </div>

        {image ? (
          <div className="relative mx-auto mt-3 w-fit overflow-hidden rounded-3xl">
            <img src={image} alt="" className="aspect-[4/5] h-[min(42dvh,420px)] max-w-full object-cover" />
            <button onClick={() => setImage("")} aria-label="Remove photo" className="press absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-black/50 text-white backdrop-blur">
              <X size={16} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => file.current?.click()}
            className="press mt-3 flex h-28 w-full flex-col items-center justify-center gap-1.5 rounded-3xl border border-dashed border-line-strong text-ink-soft"
          >
            <ImagePlus size={22} />
            <span className="text-[13px] font-semibold">Add a photo</span>
          </button>
        )}
        <input ref={file} type="file" accept="image/*" className="hidden" onChange={pick} />

        <div role="radiogroup" aria-label="Post or story" className="mt-4 flex rounded-full bg-surface-2 p-1">
          {([[false, "Post"], [true, "Story, 24 hours"]] as const).map(([v, l]) => (
            <button key={l} type="button" role="radio" aria-checked={story === v} onClick={() => { haptic("tick"); setStory(v); }} className={`press flex-1 rounded-full py-2 text-[13.5px] font-semibold ${story === v ? "bg-surface text-ink shadow-sm" : "text-ink-soft"}`}>{l}</button>
          ))}
        </div>
        <div className="mt-3">
          {story ? <p className="px-1 text-[13px] leading-snug text-ink-soft">Only your friends, and people you follow who follow you back, can see it. It goes after a day.</p> : <AudiencePicker value={audience} onChange={setAudience} isPrivate={me?.isPrivate} />}
        </div>

        {err && <p className="mt-3 text-[13px] text-rose">{err}</p>}
        <button
          onClick={post}
          disabled={!can}
          className="press mt-4 h-12 w-full rounded-full bg-mint text-[15px] font-semibold text-white transition-opacity disabled:opacity-40"
          style={{ boxShadow: can ? "var(--shadow-mint)" : undefined }}
        >
          {busy ? "Posting" : story ? "Share story" : "Post"}
        </button>
      </motion.div>
    </>
  );
}
