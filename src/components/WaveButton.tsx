"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Hand, Loader2, MessageCircle, Check } from "lucide-react";
import { apiPost } from "@/lib/client";
import { cn } from "@/lib/utils";

export type WaveState = "none" | "sent" | "received" | "connected";

// A low-stakes intro. No cold DMs: a wave must be accepted before a chat opens.
export function WaveButton({ userId, initial, chatId: initialChatId, size = "md" }: { userId: string; initial: WaveState; chatId?: string; size?: "sm" | "md" }) {
  const router = useRouter();
  const [state, setState] = useState<WaveState>(initial);
  const [chatId, setChatId] = useState(initialChatId);
  const [busy, setBusy] = useState(false);
  const ic = size === "sm" ? 14 : 16;
  const base = cn("inline-flex items-center justify-center gap-1.5 rounded-full font-bold transition-colors", size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm");

  async function wave() {
    if (busy) return;
    setBusy(true);
    try {
      const r = await apiPost<{ status: WaveState; chatId?: string }>("/api/waves", { toUserId: userId });
      if (r.status === "connected" && r.chatId) { setChatId(r.chatId); setState("connected"); router.push(`/chats/dm_${r.chatId}`); }
      else setState("sent");
    } catch { /* ignore */ } finally { setBusy(false); }
  }

  if (state === "connected" && chatId)
    return <Link href={`/chats/dm_${chatId}`} className={cn(base, "border border-line-strong text-ink")}><MessageCircle size={ic} /> Message</Link>;
  if (state === "sent")
    return <span className={cn(base, "bg-surface-2 text-ink-soft")}><Check size={ic} /> Waved</span>;
  return (
    <button onClick={wave} disabled={busy} className={cn(base, "border border-coral bg-coral-soft text-coral-ink")}>
      {busy ? <Loader2 className="animate-spin" size={ic} /> : <Hand size={ic} />}
      {state === "received" ? "Wave back" : "Wave"}
    </button>
  );
}
