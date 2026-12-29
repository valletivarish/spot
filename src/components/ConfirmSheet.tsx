"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useDialog } from "./useDialog";

/**
 * Ask before something that can't be undone. `onConfirm` returns an error message to show here
 * (and keep the sheet open) or null when it worked; the caller closes the sheet.
 */
export function ConfirmSheet({ title, body, confirm, keep = "Keep it", onConfirm, onClose }: {
  title: string;
  body: string;
  confirm: string;
  keep?: string;
  onConfirm: () => Promise<string | null> | string | null;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const box = useDialog(() => !busy && onClose());

  async function go() {
    if (busy) return;
    setBusy(true);
    setErr("");
    const m = await onConfirm();
    setBusy(false);
    if (m) setErr(m);
  }

  return (
    <>
      <motion.button aria-label="Close" className="fixed inset-0 z-[70] bg-black/35" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !busy && onClose()} />
      <motion.div
        ref={box}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="fixed inset-x-0 bottom-0 z-[71] mx-auto max-w-[440px] rounded-t-[28px] bg-bg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", duration: 0.4, bounce: 0.1 }}
      >
        <span aria-hidden className="mx-auto mb-3 block h-1 w-10 rounded-full bg-line-strong" />
        <h2 className="px-1 font-display text-[20px] font-semibold text-ink">{title}</h2>
        <p className="mt-1 px-1 text-[14px] leading-snug text-ink-soft">{body}</p>
        {err && <p role="alert" className="mt-2 px-1 text-[13px] font-semibold text-rose">{err}</p>}
        <div className="mt-4 flex gap-2.5">
          <button onClick={onClose} disabled={busy} className="press h-12 flex-1 rounded-full bg-surface-2 text-[15px] font-semibold text-ink-soft disabled:opacity-60">
            {keep}
          </button>
          <button onClick={go} disabled={busy} aria-busy={busy} className="press flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-rose text-[15px] font-semibold text-white disabled:opacity-70">
            {busy && <Loader2 size={16} className="animate-spin" />}
            {confirm}
          </button>
        </div>
      </motion.div>
    </>
  );
}
