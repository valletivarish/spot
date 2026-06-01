"use client";

import { useState } from "react";
import { UserPlus, UserCheck, Loader2 } from "lucide-react";
import { apiPost } from "@/lib/client";
import { cn } from "@/lib/utils";

export function FollowButton({
  username,
  initial,
  size = "md",
  onChange,
}: {
  username: string;
  initial?: boolean;
  size?: "sm" | "md";
  onChange?: (following: boolean) => void;
}) {
  const [following, setFollowing] = useState(!!initial);
  const [busy, setBusy] = useState(false);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    const next = !following;
    setFollowing(next); // optimistic
    try {
      const r = await apiPost<{ following: boolean }>(`/api/users/${username}/follow`);
      setFollowing(r.following);
      onChange?.(r.following);
    } catch {
      setFollowing(!next); // revert
    } finally {
      setBusy(false);
    }
  }

  const sm = size === "sm";
  return (
    <button
      onClick={toggle}
      disabled={busy}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full font-bold transition-colors disabled:opacity-70",
        sm ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm",
        following
          ? "border border-line-strong bg-surface text-ink-soft"
          : "bg-coral text-white"
      )}
    >
      {busy ? (
        <Loader2 size={sm ? 13 : 15} className="animate-spin" />
      ) : following ? (
        <UserCheck size={sm ? 14 : 16} />
      ) : (
        <UserPlus size={sm ? 14 : 16} />
      )}
      {following ? "Following" : "Follow"}
    </button>
  );
}
