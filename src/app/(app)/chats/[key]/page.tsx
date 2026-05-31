"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { ArrowLeft, Send } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { useApp } from "@/components/app/AppContext";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

type Msg = { id: string; authorId: string; author?: { name: string; avatarSeed: string }; text: string; createdAt: string };

export default function ChatThread() {
  const { key } = useParams<{ key: string }>();
  const router = useRouter();
  const { user } = useApp();
  const { data, mutate } = useSWR<{ chat: { title: string; kind: string }; messages: Msg[] }>(`/api/chats/${key}`, fetcher, { refreshInterval: 4000 });
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [data?.messages?.length]);

  async function send() {
    const t = text.trim();
    if (!t) return;
    setText("");
    try { await apiPost(`/api/chats/${key}/messages`, { text: t }); mutate(); } catch { /* ignore */ }
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/90 px-3 py-3 backdrop-blur-xl">
        <button onClick={() => router.push("/chats")} className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></button>
        <div className="min-w-0">
          <h1 className="line-clamp-1 font-display font-bold text-ink">{data?.chat.title ?? "Chat"}</h1>
          <p className="text-xs capitalize text-ink-faint">{data?.chat.kind} chat</p>
        </div>
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-4">
        {!data ? (
          [0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-1/2" />)
        ) : data.messages.length === 0 ? (
          <p className="mt-10 text-center text-sm text-ink-faint">Say hi 👋 — start the conversation.</p>
        ) : (
          data.messages.map((m) => {
            const mine = m.authorId === user?.id;
            return (
              <div key={m.id} className={cn("flex items-end gap-2", mine && "flex-row-reverse")}>
                {!mine && <Avatar name={m.author?.name ?? "?"} seed={m.author?.avatarSeed} size={28} />}
                <div className={cn("max-w-[75%] rounded-2xl px-3.5 py-2 text-[15px]", mine ? "bg-coral text-white" : "bg-surface-2 text-ink")}>
                  {!mine && <p className="text-xs font-bold text-coral-ink">{m.author?.name}</p>}
                  {m.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <div className="sticky bottom-0 flex items-center gap-2 border-t border-line bg-paper px-3 py-2.5 safe-bottom">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Message…" className="flex-1 rounded-full border border-line-strong bg-surface px-4 py-2.5 text-ink outline-none focus:border-coral" />
        <button onClick={send} disabled={!text.trim()} className="grid size-11 shrink-0 place-items-center rounded-full bg-coral text-white disabled:opacity-50"><Send size={18} /></button>
      </div>
    </div>
  );
}
