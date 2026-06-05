"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Heart, X, MapPin, Loader2, Sparkles, Flame } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import type { UserDTO } from "@/lib/dto";

type Candidate = UserDTO & { datingBio?: string; age?: number; distanceKm?: number };
const catLabel = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id)?.label ?? id;

export default function DatingDiscover() {
  const { data, mutate } = useSWR<{ candidates: Candidate[] }>("/api/dating/discover", fetcher);
  const [i, setI] = useState(0);
  const [busy, setBusy] = useState(false);
  const [match, setMatch] = useState<{ name: string; chatId: string } | null>(null);

  const list = data?.candidates ?? [];
  const c = list[i];

  async function act(kind: "like" | "pass") {
    if (!c || busy) return;
    setBusy(true);
    try {
      if (kind === "pass") {
        await apiPost("/api/dating/pass", { userId: c.id });
      } else {
        const r = await apiPost<{ status: string; chatId?: string }>("/api/waves", { toUserId: c.id });
        if (r.status === "connected" && r.chatId) setMatch({ name: c.name.split(" ")[0], chatId: r.chatId });
      }
      if (i + 1 >= list.length) { await mutate(); setI(0); } else { setI((n) => n + 1); }
    } finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-[calc(100dvh-96px)] flex-col">
      <header className="flex items-center justify-between px-4 pb-1 pt-4">
        <h1 className="flex items-center gap-1.5 font-display text-2xl font-extrabold text-ink"><Flame size={22} className="text-rose" /> Discover</h1>
        <span className="text-xs font-semibold text-ink-faint">people near you</span>
      </header>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-2">
        {!data ? (
          <Skeleton className="h-[480px] w-full rounded-3xl" />
        ) : !c ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="relative mb-5 grid size-20 place-items-center">
              <span className="ping-ring absolute inset-0 rounded-full border border-rose/40" />
              <span className="grid size-14 place-items-center rounded-2xl bg-surface shadow-[var(--shadow-sm)]"><Heart size={26} className="text-rose" /></span>
            </span>
            <h2 className="font-display text-xl font-extrabold text-ink">That&apos;s everyone for now</h2>
            <p className="mt-2 max-w-[18rem] text-sm text-ink-soft">You&apos;ve seen everyone nearby. Check back soon, or widen your preferences.</p>
            <Link href="/dating/profile" className="mt-5"><Button variant="secondary">Edit preferences</Button></Link>
          </div>
        ) : (
          <>
            {/* The card */}
            <div className="flex-1 overflow-hidden rounded-3xl border border-line bg-surface shadow-[var(--shadow-md)]">
              <div className="relative grid h-72 place-items-center bg-rose/10">
                <Avatar name={c.name} seed={c.avatarSeed} size={132} verified={c.verification !== "none"} />
              </div>
              <div className="p-4">
                <p className="font-display text-2xl font-extrabold text-ink">{c.name.split(" ")[0]}{c.age ? `, ${c.age}` : ""}</p>
                <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-soft">
                  <MapPin size={14} className="text-rose" /> {c.neighborhood ?? "Nearby"}{c.distanceKm != null ? ` · ${c.distanceKm.toFixed(1)} km` : ""}
                </p>
                {c.datingBio && <p className="mt-2.5 text-sm leading-relaxed text-ink">{c.datingBio}</p>}
                {c.interests?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.interests.slice(0, 5).map((id) => (
                      <span key={id} className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink-soft">{catLabel(id)}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Pass / Like */}
            <div className="mt-4 flex items-center justify-center gap-6">
              <button onClick={() => act("pass")} disabled={busy} aria-label="Pass"
                className="press grid size-16 place-items-center rounded-full border border-line-strong bg-surface text-ink-soft shadow-[var(--shadow-sm)] disabled:opacity-50">
                <X size={28} />
              </button>
              <button onClick={() => act("like")} disabled={busy} aria-label="Like"
                className="press grid size-20 place-items-center rounded-full bg-rose text-white shadow-[0_8px_22px_-6px_rgba(255,143,163,0.7)] disabled:opacity-50">
                {busy ? <Loader2 size={30} className="animate-spin" /> : <Heart size={32} fill="currentColor" />}
              </button>
            </div>
          </>
        )}
      </div>

      {/* It's a match */}
      {match && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-6" role="dialog">
          <button aria-label="Close" className="absolute inset-0 bg-black/60" onClick={() => setMatch(null)} />
          <div className="relative z-10 w-full max-w-[320px] rounded-3xl border border-line bg-paper p-6 text-center">
            <Sparkles size={32} className="mx-auto text-rose" />
            <p className="mt-2 font-display text-2xl font-extrabold text-ink">It&apos;s a match!</p>
            <p className="mt-1 text-sm text-ink-soft">You and {match.name} liked each other.</p>
            <Link href={`/chats/dm_${match.chatId}`} className="mt-4 block"><Button block>Say hi</Button></Link>
            <button onClick={() => setMatch(null)} className="mt-2 text-sm font-bold text-ink-soft">Keep swiping</button>
          </div>
        </div>
      )}
    </div>
  );
}
