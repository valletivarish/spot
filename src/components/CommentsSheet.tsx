"use client";

import { useState } from "react";
import useSWR from "swr";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Loader2 } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { Avatar } from "./ui/Avatar";
import { Skeleton } from "./ui/Skeleton";
import { relativeTime } from "@/lib/utils";

type CommentDTO = {
  id: string;
  text: string;
  createdAt: string;
  author?: { name: string; avatarSeed: string; username: string } | null;
};

export function CommentsSheet({
  postId,
  open,
  onClose,
  onAdded,
}: {
  postId: string;
  open: boolean;
  onClose: () => void;
  onAdded?: () => void;
}) {
  const { data, mutate, isLoading } = useSWR<{ comments: CommentDTO[] }>(
    open ? `/api/posts/${postId}/comments` : null,
    fetcher
  );
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const comments = data?.comments ?? [];

  async function send() {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setText("");
    try {
      await apiPost(`/api/posts/${postId}/comments`, { text: t });
      await mutate();
      onAdded?.();
    } catch {
      setText(t); // restore on failure
    } finally {
      setBusy(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[55] flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog">
          <button aria-label="Close" className="absolute inset-0 bg-black/55" onClick={onClose} />
          <motion.div
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 460, damping: 34 }}
            className="relative z-10 flex h-[72vh] w-full max-w-[480px] flex-col rounded-t-3xl border-t border-line bg-paper"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="font-display text-lg font-extrabold text-ink">Comments</h2>
              <button onClick={onClose} className="grid size-8 place-items-center rounded-full bg-surface-2 text-ink-soft"><X size={16} /></button>
            </div>

            <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-3">
              {isLoading ? (
                [0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)
              ) : comments.length ? (
                comments.map((c) => (
                  <div key={c.id} className="flex gap-2.5">
                    <Avatar name={c.author?.name ?? "?"} seed={c.author?.avatarSeed} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-baseline gap-1.5">
                        <span className="text-sm font-bold text-ink">{c.author?.name ?? "Someone"}</span>
                        <span className="text-[11px] text-ink-faint">{relativeTime(c.createdAt)}</span>
                      </p>
                      <p className="break-words text-[15px] leading-snug text-ink">{c.text}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="mt-10 text-center text-sm text-ink-faint">No comments yet. Be the first.</p>
              )}
            </div>

            <div className="flex items-center gap-2 border-t border-line p-3 safe-bottom">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Add a comment…"
                className="flex-1 rounded-full border border-line-strong bg-surface px-4 py-2.5 text-ink outline-none focus:border-coral"
              />
              <button onClick={send} disabled={!text.trim() || busy} className="grid size-11 shrink-0 place-items-center rounded-full bg-coral text-white disabled:opacity-50">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
