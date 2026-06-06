"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Send, Loader2, Radio } from "lucide-react";

type Msg = { id: string; fromId: string; name: string; photo: string; text: string };
type Room = { meId: string; title: string; topic: string; neighborhood: string; live: number; messages: Msg[] };

export default function VibeRoom() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [room, setRoom] = useState<Room | null>(null);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    fetch(`/api/meet/vibes/${id}`).then((r) => r.json()).then((d) => setRoom(d.error ? null : d)).catch(() => setRoom(null));
  }, [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [room?.messages.length]);

  async function send() {
    const body = text.trim();
    if (!body || !room) return;
    setText("");
    const optimistic: Msg = { id: `tmp-${Date.now()}`, fromId: room.meId, name: "You", photo: "", text: body };
    setRoom({ ...room, messages: [...room.messages, optimistic] });
    await fetch(`/api/meet/vibes/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: body }) }).catch(() => {});
    load();
  }

  if (!room) {
    return (
      <div className="theme-day grid h-dvh place-items-center bg-bg">
        <Loader2 className="animate-spin text-mint-deep" />
      </div>
    );
  }

  return (
    <div className="theme-day flex h-dvh flex-col bg-bg text-ink">
      <header className="flex items-center gap-3 border-b border-line bg-surface/85 px-3 py-2.5 backdrop-blur-xl pt-[max(0.625rem,env(safe-area-inset-top))]">
        <button onClick={() => router.push("/meet/vibes")} className="press grid size-9 place-items-center rounded-full text-ink-soft">
          <ArrowLeft size={20} />
        </button>
        <span className="grid size-9 place-items-center rounded-xl bg-mint-soft text-mint-deep">
          <Radio size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-semibold leading-tight text-ink">{room.title}</p>
          <p className="truncate text-[11px] text-ink-faint">{room.topic}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-mint-soft px-2.5 py-1 text-[11px] font-bold text-mint-deep">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint-deep opacity-75" />
            <span className="relative inline-flex size-1.5 rounded-full bg-mint-deep" />
          </span>
          <span className="tnum">{room.live}</span>
        </span>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {room.messages.length === 0 ? (
          <div className="grid h-full place-items-center text-center">
            <div>
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-mint-soft text-mint-deep">
                <Radio size={26} />
              </span>
              <p className="mt-3 font-display text-lg font-semibold text-ink">You are early</p>
              <p className="mt-1 text-sm text-ink-soft">Be the first to say something in {room.title}.</p>
            </div>
          </div>
        ) : (
          room.messages.map((m) => {
            const mine = m.fromId === room.meId;
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}
              >
                {!mine && m.photo && <img src={m.photo} alt="" className="size-7 shrink-0 rounded-full object-cover" />}
                <div className={`max-w-[76%] ${mine ? "items-end" : ""}`}>
                  {!mine && <p className="mb-0.5 ml-1 text-[11px] font-semibold text-ink-faint">{m.name}</p>}
                  <span
                    className={`block rounded-2xl px-3.5 py-2 text-[15px] leading-snug ${
                      mine ? "rounded-br-md bg-mint text-white" : "rounded-bl-md border border-line bg-surface text-ink"
                    }`}
                  >
                    {m.text}
                  </span>
                </div>
              </motion.div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-line bg-surface px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Say something to the room"
            className="h-11 flex-1 rounded-full border border-line-strong bg-bg-2 px-4 text-[15px] text-ink outline-none placeholder:text-ink-faint focus:border-mint"
          />
          <button onClick={send} disabled={!text.trim()} className="press grid size-11 shrink-0 place-items-center rounded-full bg-mint text-white disabled:opacity-40" aria-label="Send">
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
