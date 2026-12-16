"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Clock, Loader2, UserCheck, UserPlus } from "lucide-react";
import { haptic } from "@/lib/haptics";
import type { FriendStatus } from "@/lib/friends";

export type FriendAction = "request" | "accept" | "decline" | "cancel" | "remove";

/** Calls the friends API and returns the new status, or throws a message to show. */
export async function friendAction(targetId: string, action: FriendAction): Promise<FriendStatus> {
  const r = await fetch("/api/meet/friends", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ targetId, action }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d?.error || "Couldn't update. Try again.");
  return d.status as FriendStatus;
}

const LOOK: Record<FriendStatus, { label: string; Icon: typeof UserPlus; cls: string }> = {
  none: { label: "Add friend", Icon: UserPlus, cls: "bg-mint text-white" },
  sent: { label: "Requested", Icon: Clock, cls: "bg-surface-2 text-ink-soft" },
  received: { label: "Accept", Icon: Check, cls: "bg-mint text-white" },
  friends: { label: "Friends", Icon: UserCheck, cls: "bg-mint-soft text-mint-deep" },
};

/**
 * One button that walks the whole request flow: Add friend → Requested (tap to take it back)
 * → Friends. When they asked first it reads Accept. Friends is a quiet state; unfriending lives
 * on the Friends page so it never happens by accident.
 */
export function FriendButton({
  targetId,
  name,
  status,
  onChange,
  onError,
  labelClassName = "",
}: {
  targetId: string;
  name: string;
  status: FriendStatus;
  onChange: (s: FriendStatus) => void;
  onError?: (msg: string) => void;
  /** Extra classes for the text label, e.g. to hide it in a narrow row (the icon and aria-label stay). */
  labelClassName?: string;
}) {
  const reduce = useReducedMotion();
  const [busy, setBusy] = useState(false);
  const look = LOOK[status];

  async function tap() {
    if (busy || status === "friends") return;
    const action: FriendAction = status === "none" ? "request" : status === "received" ? "accept" : "cancel";
    haptic(action === "cancel" ? "tick" : "success");
    setBusy(true);
    try {
      onChange(await friendAction(targetId, action));
    } catch (e) {
      onError?.((e as Error).message);
    }
    setBusy(false);
  }

  const aria =
    status === "none" ? `Add ${name} as a friend` : status === "sent" ? `Cancel friend request to ${name}` : status === "received" ? `Accept ${name}'s friend request` : `You and ${name} are friends`;

  return (
    <button
      onClick={tap}
      disabled={busy}
      aria-label={aria}
      aria-disabled={status === "friends"}
      className={`press flex h-10 shrink-0 items-center justify-center overflow-hidden rounded-full px-3.5 text-[13.5px] font-semibold transition-colors duration-200 ${look.cls} ${status === "friends" ? "cursor-default" : ""}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={status}
          initial={{ opacity: 0, y: reduce ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : -8 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-1.5"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <look.Icon size={15} strokeWidth={2.4} />}
          <span className={labelClassName}>{look.label}</span>
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
