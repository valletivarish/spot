"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Lock, MessageCircle } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";

type Match = {
  id: string;
  name: string;
  age: number;
  neighborhood: string;
  photo: string;
  matchedAt?: string;
};

// matched in the last two days: gets the rose ring and a "New" tag
const NEW_MS = 48 * 60 * 60 * 1000;
const isNew = (m: Match) =>
  !!m.matchedAt && Date.now() - new Date(m.matchedAt).getTime() < NEW_MS;

export default function Matches() {
  const router = useRouter();
  const [data, setData] = useState<{
    matches: Match[];
    likedMeCount: number;
  } | null>(null);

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
      .then((d) =>
        setData({
          matches: d.matches ?? [],
          likedMeCount: d.likedMeCount ?? 0,
        }),
      )
      .catch(() => setData({ matches: [], likedMeCount: 0 }));
  }, []);

  if (!data) {
    return (
      <div
        role="status"
        aria-label="Loading matches"
        className="px-4 pt-[max(1rem,env(safe-area-inset-top))]"
      >
        <div className="space-y-2 pb-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="mb-6 flex gap-3">
          {Array.from({ length: 5 }, (_, k) => (
            <Skeleton key={k} className="size-[68px] shrink-0 rounded-full!" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }, (_, k) => (
            <Skeleton key={k} className="aspect-[3/4] w-full rounded-2xl!" />
          ))}
        </div>
      </div>
    );
  }

  const fresh = data.matches.filter(isNew);

  return (
    <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="pb-5">
        <h1 className="font-display text-[32px] font-semibold leading-none text-ink">Matches</h1>
        <p className="mt-1.5 text-[13px] text-ink-faint">
          {data.matches.length > 0
            ? `${data.matches.length} ${data.matches.length === 1 ? "match" : "matches"}${fresh.length ? ` · ${fresh.length} new` : ""}`
            : "When you both like each other, they show up here"}
        </p>
      </header>

      {/* story strip: who liked you first, then every match, newest first with a rose ring */}
      {(data.likedMeCount > 0 || data.matches.length > 0) && (
        <div className="no-bar -mx-4 mb-6 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
          {data.likedMeCount > 0 && (
            <Link href="/dating" className="press flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5">
              <span className="grid size-[68px] place-items-center rounded-full bg-gradient-to-br from-[#ff6a8b] to-rose-deep text-white" style={{ boxShadow: "var(--shadow-rose)" }}>
                <span className="flex flex-col items-center leading-none">
                  <span className="tnum font-display text-[22px]">{data.likedMeCount}</span>
                  <Lock size={11} className="mt-0.5 opacity-80" />
                </span>
              </span>
              <span className="w-full truncate text-center text-[12px] font-medium text-ink-soft">Likes you</span>
            </Link>
          )}
          {data.matches.map((m) => {
            const n = isNew(m);
            return (
              <button key={m.id} onClick={() => openChat(m.id)} aria-label={`Message ${m.name}`} className="press flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5">
                <span className={`rounded-full p-[2.5px] ${n ? "bg-gradient-to-br from-[#ff6a8b] via-rose to-ember" : "bg-white/10"}`}>
                  <img src={m.photo} alt="" className="size-[63px] rounded-full border-[3px] border-bg object-cover" />
                </span>
                <span className={`w-full truncate text-center text-[12px] font-medium ${n ? "text-ink" : "text-ink-soft"}`}>{m.name.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
      )}

      {data.matches.length === 0 ? (
        <div className="pop-in mt-4 flex flex-col items-center rounded-[32px] border border-white/[0.08] bg-white/[0.04] px-6 py-14 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-rose-soft text-rose">
            <Heart size={24} />
          </span>
          <h2 className="mt-4 font-display text-[22px] font-semibold text-ink">No matches yet</h2>
          <p className="mt-1.5 max-w-[26ch] text-sm text-ink-soft">Like a few people on Discover and the mutual ones land here</p>
          <Link href="/dating" className="press mt-5 rounded-full bg-gradient-to-r from-[#ff6a8b] to-rose-deep px-5 py-2.5 text-sm font-semibold text-white">
            Start swiping
          </Link>
        </div>
      ) : (
        <>
          <h2 className="mb-3 font-display text-[22px] font-semibold text-ink">Say hello</h2>
          <div className="stagger grid grid-cols-2 gap-3">
            {data.matches.map((m) => {
              const n = isNew(m);
              // wrapper takes the stagger animation; its fill would otherwise pin transform and cancel .press
              return (
                <div key={m.id}>
                  <button
                    onClick={() => openChat(m.id)}
                    aria-label={`Message ${m.name}`}
                    className="press lift relative block aspect-[3/4] w-full overflow-hidden rounded-2xl bg-surface-2 text-left"
                    style={{ boxShadow: n ? "var(--shadow-rose)" : "var(--shadow-card)" }}
                  >
                    <img src={m.photo} alt="" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b0707]/90 via-[#0b0707]/20 via-40% to-transparent" />
                    {n && (
                      <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-rose px-2 py-1 text-[11px] font-semibold text-white">
                        <span className="size-1.5 rounded-full bg-white" /> New
                      </span>
                    )}
                    <span className="absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md" aria-hidden>
                      <MessageCircle size={15} />
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-3">
                      <p className="flex items-baseline gap-1.5 font-display text-[22px] leading-none text-white">
                        <span className="truncate">{m.name.split(" ")[0]}</span>
                        <span className="tnum text-[17px] font-light text-white/55">{m.age}</span>
                      </p>
                      <p className="mt-1 truncate text-[12px] text-white/70">{m.neighborhood}</p>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
