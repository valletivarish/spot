"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageCircle } from "lucide-react";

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

  if (!convos) {
    return (
      <div className="grid h-[70dvh] place-items-center">
        <Loader2 className="animate-spin text-mint" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-4">
      <h1 className="font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink">Chats</h1>
      <p className="mt-1.5 text-sm text-ink-soft">Your conversations with people you met.</p>

      {convos.length === 0 ? (
        <div className="mt-10 grid place-items-center rounded-3xl border border-line bg-surface py-16 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-mint-soft text-mint-deep">
            <MessageCircle size={26} />
          </span>
          <h2 className="mt-4 font-display text-xl font-semibold text-ink">No chats yet</h2>
          <p className="mt-1.5 max-w-[26ch] text-sm text-ink-soft">Say hi to someone on the People tab to start talking.</p>
        </div>
      ) : (
        <div className="mt-4 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
          {convos.map((c) => (
            <button
              key={c.id}
              onClick={() => router.push(`/chat/${c.id}`)}
              className="press flex w-full items-center gap-3 px-3.5 py-3 text-left"
            >
              <img src={c.other.photo} alt="" className="size-12 shrink-0 rounded-full object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-display text-base font-semibold text-ink">{c.other.name}</p>
                  <span className="shrink-0 text-[11px] text-ink-faint">{timeLabel(c.lastMessageAt)}</span>
                </div>
                <p className="truncate text-[13px] text-ink-soft">{c.lastText || "Say hello"}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
