"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { FollowStatus } from "@/lib/follows";
import { haptic } from "@/lib/haptics";

export async function followAction(targetId: string, action: "follow" | "unfollow" | "accept" | "decline" | "remove"): Promise<{ status?: FollowStatus }> {
  const r = await fetch("/api/meet/follow", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetId, action }) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw new Error(d?.error ?? "That didn't go through. Try again.");
  return d;
}

/** Follow, or say you already do. A private account shows "Requested" until they say yes. */
export function FollowButton({ id, name, status, onChange, onError, className = "" }: { id: string; name: string; status: FollowStatus; onChange: (s: FollowStatus) => void; onError: (m: string) => void; className?: string }) {
  const [busy, setBusy] = useState(false);
  async function tap() {
    haptic("tap");
    setBusy(true);
    try {
      onChange((await followAction(id, status === "none" ? "follow" : "unfollow")).status ?? "none");
    } catch (e) {
      onError((e as Error).message);
    }
    setBusy(false);
  }
  const text = status === "none" ? "Follow" : status === "following" ? "Following" : "Requested";
  return (
    <button onClick={tap} disabled={busy} aria-label={status === "none" ? `Follow ${name}` : status === "following" ? `Unfollow ${name}` : `Cancel your request to follow ${name}`}
      className={`press flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold ${status === "none" ? "bg-ink text-bg" : "bg-surface-2 text-ink"} ${className}`}>
      {busy && <Loader2 size={14} className="animate-spin" />} {text}
    </button>
  );
}
