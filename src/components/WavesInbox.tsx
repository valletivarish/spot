"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Hand, Loader2 } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { Avatar } from "@/components/ui/Avatar";
import type { UserDTO } from "@/lib/dto";

type Wave = { id: string; message?: string; from: UserDTO | null };

// People who waved at you, awaiting accept (opens the chat) or ignore. The only
// way a 1:1 chat opens, so it reads as "requests", not cold DMs.
export function WavesInbox() {
  const router = useRouter();
  const { data, mutate } = useSWR<{ waves: Wave[] }>("/api/waves", fetcher);
  const [busy, setBusy] = useState<string | null>(null);
  const waves = data?.waves?.filter((w) => w.from) ?? [];
  if (waves.length === 0) return null;

  async function respond(id: string, action: "accept" | "ignore") {
    setBusy(id);
    try {
      const r = await apiPost<{ chatId?: string }>(`/api/waves/${id}/respond`, { action });
      await mutate();
      if (action === "accept" && r.chatId) router.push(`/chats/dm_${r.chatId}`);
    } finally { setBusy(null); }
  }

  return (
    <section className="border-b-[6px] border-line/60 px-4 pb-3 pt-1">
      <h2 className="mb-2 flex items-center gap-1.5 font-display text-sm font-bold text-ink"><Hand size={15} className="text-coral" /> Waves</h2>
      <div className="space-y-2">
        {waves.map((w) => (
          <div key={w.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
            <Avatar name={w.from!.name} seed={w.from!.avatarSeed} size={42} />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 font-display text-sm font-bold text-ink">{w.from!.name}</p>
              <p className="line-clamp-1 text-xs text-ink-soft">{w.message || "waved to connect"}</p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <button disabled={busy === w.id} onClick={() => respond(w.id, "ignore")}
                className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink-soft disabled:opacity-50">Ignore</button>
              <button disabled={busy === w.id} onClick={() => respond(w.id, "accept")}
                className="flex items-center gap-1 rounded-full bg-coral px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">
                {busy === w.id ? <Loader2 size={13} className="animate-spin" /> : null} Wave back
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
