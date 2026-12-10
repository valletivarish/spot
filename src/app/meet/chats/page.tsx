"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";

type Convo = {
  id: string;
  kind: string;
  other: { name: string; neighborhood: string; photo: string };
  lastText: string;
  lastMessageAt: string | null;
};

function timeLabel(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const sameDay = new Date().toDateString() === d.toDateString();
  return new Intl.DateTimeFormat("en-IN", sameDay ? { hour: "numeric", minute: "2-digit", hour12: true } : { day: "numeric", month: "short" }).format(d);
}

export default function FriendChats() {
  const router = useRouter();
  const [convos, setConvos] = useState<Convo[] | null>(null);

  useEffect(() => {
    fetch("/api/chat?kind=friends")
      .then((r) => r.json())
      .then((d) => setConvos(d.convos ?? []))
      .catch(() => setConvos([]));
  }, []);

  return (
    <div className="px-4 pt-4">
      <h1 className="font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink">Chats</h1>
      <p className="mt-1.5 text-sm text-ink-soft">Your conversations with people you met.</p>

      {!convos ? (
        <div role="status" aria-label="Loading chats" className="mt-4 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface" style={{ boxShadow: "var(--shadow-card)" }}>
          {["w-3/5", "w-5/6", "w-1/2", "w-2/3"].map((w, i) => (
            <div key={i} className="flex items-center gap-3 px-3.5 py-3">
              <Skeleton className="size-12 shrink-0 rounded-full!" />
              <div className="flex-1 space-y-2">
                <div className="flex justify-between gap-6">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-2.5 w-9" />
                </div>
                <Skeleton className={`h-3 rounded-lg! ${w}`} />
              </div>
            </div>
          ))}
        </div>
      ) : convos.length === 0 ? (
        <div className="pop-in mt-10 grid place-items-center rounded-3xl border border-line bg-surface py-16 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-mint-soft text-mint-deep">
            <MessageCircle size={26} />
          </span>
          <h2 className="mt-4 font-display text-xl font-semibold text-ink">No chats yet</h2>
          <p className="mt-1.5 max-w-[26ch] text-sm text-ink-soft">Say hi to someone on the People tab to start talking.</p>
        </div>
      ) : (
        // rows are wrapped: .stagger's fill-mode would otherwise override .press's :active transform
        <div className="stagger mt-4 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface" style={{ boxShadow: "var(--shadow-card)" }}>
          {convos.map((c) => (
            <div key={c.id}>
              <button
                onClick={() => router.push(`/chat/${c.id}`)}
                className="press group flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors active:bg-bg-2"
              >
                <img src={c.other.photo} alt="" className="size-12 shrink-0 rounded-full object-cover ring-2 ring-mint-soft" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-display text-base font-semibold text-ink">{c.other.name}</p>
                    <span className="tnum shrink-0 text-[11px] text-ink-faint">{timeLabel(c.lastMessageAt)}</span>
                  </div>
                  <p className={`truncate text-[13px] ${c.lastText ? "text-ink-soft" : "italic text-mint-deep"}`}>{c.lastText || "Say hello"}</p>
                </div>
                <ChevronRight size={16} className="shrink-0 text-ink-faint transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
