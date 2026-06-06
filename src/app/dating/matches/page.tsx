"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Loader2, Lock } from "lucide-react";

type Match = { id: string; name: string; age: number; neighborhood: string; photo: string };

export default function Matches() {
  const router = useRouter();
  const [data, setData] = useState<{ matches: Match[]; likedMeCount: number } | null>(null);

  async function openChat(targetId: string) {
    const r = await fetch("/api/chat/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ targetId, kind: "dating" }),
    });
    const d = await r.json();
    if (d.convoId) router.push(`/chat/${d.convoId}`);
  }

  useEffect(() => {
    fetch("/api/dating/matches")
      .then((r) => r.json())
      .then((d) => setData({ matches: d.matches ?? [], likedMeCount: d.likedMeCount ?? 0 }))
      .catch(() => setData({ matches: [], likedMeCount: 0 }));
  }, []);

  if (!data) {
    return (
      <div className="grid h-[80dvh] place-items-center">
        <Loader2 className="animate-spin text-rose" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="pb-4">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Matches</h1>
        <p className="mt-1 text-sm text-ink-soft">When you both like each other, they show up here.</p>
      </header>

      {data.likedMeCount > 0 && (
        <div className="mb-5 flex items-center gap-3 rounded-3xl border border-rose/30 bg-rose-soft px-4 py-3.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-rose text-white">
            <Lock size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-ink">
              <span className="tnum">{data.likedMeCount}</span> {data.likedMeCount === 1 ? "person likes" : "people like"} you
            </p>
            <p className="text-xs text-ink-soft">Keep swiping to find out who.</p>
          </div>
        </div>
      )}

      {data.matches.length === 0 ? (
        <div className="mt-10 grid place-items-center rounded-[var(--radius-card)] border border-line bg-surface py-16 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-rose-soft text-rose">
            <Heart size={26} />
          </span>
          <h2 className="mt-4 font-display text-xl font-semibold text-ink">No matches yet</h2>
          <p className="mt-1.5 max-w-[26ch] text-sm text-ink-soft">Head back to Discover and start liking people you vibe with.</p>
          <Link href="/dating" className="press mt-5 rounded-full bg-rose px-5 py-2.5 text-sm font-semibold text-white">
            Start swiping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {data.matches.map((m) => (
            <button
              key={m.id}
              onClick={() => openChat(m.id)}
              className="press group relative aspect-[3/4] overflow-hidden rounded-3xl text-left"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <img src={m.photo} alt={m.name} className="h-full w-full object-cover" />
              <div className="photo-scrim absolute inset-0" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <p className="font-display text-lg font-medium leading-none text-white">
                  {m.name} <span className="tnum text-sm font-light text-white/80">{m.age}</span>
                </p>
                <p className="mt-1 text-[11px] text-white/70">{m.neighborhood}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
