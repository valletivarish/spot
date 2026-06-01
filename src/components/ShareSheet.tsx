"use client";

import { useState } from "react";
import { X, Link2, Share2, Check, MessageCircle } from "lucide-react";

export function ShareSheet({
  open, onClose, title, message, url,
}: {
  open: boolean; onClose: () => void; title: string; message: string; url: string;
}) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;
  const full = `${message}\n${url}`;
  const wa = `https://wa.me/?text=${encodeURIComponent(full)}`;

  async function native() {
    if (navigator.share) { try { await navigator.share({ title, text: message, url }); onClose(); } catch { /* cancelled */ } }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(full); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog">
      <button aria-label="Close" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-[480px] rounded-t-3xl bg-paper p-5 pb-8 safe-bottom">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" />
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-ink">Invite friends</h2>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-full bg-surface-2 text-ink-soft"><X size={16} /></button>
        </div>

        {/* Preview of the message that gets sent */}
        <div className="mb-3 whitespace-pre-wrap rounded-2xl border border-line bg-surface-2 p-3 text-sm leading-relaxed text-ink-soft">{full}</div>

        <a href={wa} target="_blank" rel="noopener noreferrer" onClick={onClose}
          className="flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left font-bold text-white" style={{ background: "#25D366" }}>
          <MessageCircle size={20} /> Send on WhatsApp
        </a>
        <button onClick={native} className="mt-2 flex w-full items-center gap-3 rounded-2xl border border-line-strong bg-surface px-4 py-3.5 text-left font-semibold text-ink">
          <Share2 size={18} className="text-coral" /> More apps…
        </button>
        <button onClick={copy} className="mt-2 flex w-full items-center gap-3 rounded-2xl border border-line-strong bg-surface px-4 py-3.5 text-left font-semibold text-ink">
          {copied ? <Check size={18} className="text-green" /> : <Link2 size={18} className="text-ink-soft" />} {copied ? "Copied message + link!" : "Copy message + link"}
        </button>
      </div>
    </div>
  );
}
