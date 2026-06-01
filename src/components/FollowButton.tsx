"use client";

import { useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { UserPlus, UserCheck, Loader2 } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { cn } from "@/lib/utils";

const KEY = "/api/me/following";

export function FollowButton({
  userId,
  username,
  initial,
  size = "md",
  onChange,
}: {
  userId?: string;
  username: string;
  initial?: boolean;
  size?: "sm" | "md";
  onChange?: (following: boolean) => void;
}) {
  const { data } = useSWR<{ following: string[] }>(KEY, fetcher);
  const { mutate } = useSWRConfig();
  const [busy, setBusy] = useState(false);

  // Prefer the shared set when loaded; fall back to the server-provided initial.
  const following = data?.following ? (userId ? data.following.includes(userId) : false) : !!initial;

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    const next = !following;
    // optimistic update of the shared set
    if (userId) {
      mutate(
        KEY,
        (cur: { following: string[] } | undefined) => {
          const set = new Set(cur?.following ?? []);
          if (next) set.add(userId);
          else set.delete(userId);
          return { following: [...set] };
        },
        false
      );
    }
    try {
      await apiPost(`/api/users/${username}/follow`);
      onChange?.(next);
    } catch {
      /* revert */
    } finally {
      mutate(KEY); // revalidate from server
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
        following ? "border border-line-strong bg-surface text-ink-soft" : "bg-coral text-white"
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
