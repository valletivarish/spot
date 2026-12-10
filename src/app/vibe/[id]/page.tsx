"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Send, Radio } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import { portraitFor } from "@/lib/photos";

type Msg = { id: string; fromId: string; name: string; photo: string; text: string };
type Room = { meId: string; title: string; topic: string; neighborhood: string; live: number; messages: Msg[] };

const EASE = [0.23, 1, 0.32, 1] as const;

// Number that rolls to its new value instead of snapping.
function Tick({ n }: { n: number }) {
  const reduce = useReducedMotion();
  return (
    <span className="relative inline-flex overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={n}
          className="tnum"
          initial={{ y: reduce ? 0 : "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: reduce ? 0 : "-100%", opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
        >
          {n}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function VibeRoom() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [room, setRoom] = useState<Room | null>(null);
  const [text, setText] = useState("");
  const [myPhoto, setMyPhoto] = useState("");
  // Index of the message where you joined (your first post), for the "you joined" marker.
  const [joinedAt, setJoinedAt] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    fetch(`/api/meet/vibes/${id}`).then((r) => r.json()).then((d) => setRoom(d.error ? null : d)).catch(() => setRoom(null));
  }, [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    fetch("/api/me/profile").then((r) => r.json()).then((d) => d?.photo && setMyPhoto(d.photo)).catch(() => {});
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [room?.messages.length]);

  const inRoom = !!room && (joinedAt !== null || room.messages.some((m) => m.fromId === room.meId));

  async function send() {
    const body = text.trim();
    if (!body || !room) return;
    setText("");
    const optimistic: Msg = { id: `tmp-${Date.now()}`, fromId: room.meId, name: "You", photo: "", text: body };
    // Posting is what puts you in the room server-side, so the first post bumps the live count.
    if (!inRoom) setJoinedAt(room.messages.length);
    setRoom({ ...room, live: room.live + (inRoom ? 0 : 1), messages: [...room.messages, optimistic] });
    await fetch(`/api/meet/vibes/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: body }) }).catch(() => {});
    load();
  }

  if (!room) {
    return (
      <div role="status" aria-label="Loading" className="theme-day flex h-dvh flex-col bg-bg">
        <div className="flex items-center gap-3 border-b border-line bg-surface px-3 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))]">
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="size-9" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-6 w-12 rounded-full" />
        </div>
        <div className="flex-1 space-y-4 px-4 py-5">
          <Skeleton className="h-10 w-3/5 rounded-2xl" />
          <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
          <Skeleton className="h-14 w-2/3 rounded-2xl" />
        </div>
      </div>
    );
  }

  const others = Math.max(0, room.live - (inRoom ? 1 : 0));
  const seats = Math.min(4, others);

  // Build the timeline; keys are positional because the list is append-only, so the optimistic
  // bubble keeps its key when the server copy replaces it and does not animate twice.
  const timeline: React.ReactNode[] = [];
  room.messages.forEach((m, i) => {
    if (i === joinedAt) {
      timeline.push(
        <motion.div
          key="joined"
          initial={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="flex justify-center"
        >
          <span className="rounded-full bg-mint-soft px-3 py-1 text-[11px] font-semibold text-mint-deep">You joined the room</span>
        </motion.div>,
      );
    }
    const mine = m.fromId === room.meId;
    const prev = room.messages[i - 1];
    const grouped = !!prev && prev.fromId === m.fromId;
    timeline.push(
      <motion.div
        key={i}
        initial={{ opacity: 0, x: reduce ? 0 : mine ? 18 : -18, scale: reduce ? 1 : 0.96 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        transition={{ duration: 0.26, ease: EASE }}
        style={{ transformOrigin: mine ? "bottom right" : "bottom left" }}
        className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"} ${grouped ? "-mt-1.5" : ""}`}
      >
        {!mine && (m.photo && !grouped ? <img src={m.photo} alt="" className="size-7 shrink-0 rounded-full object-cover" /> : <span className="w-7 shrink-0" />)}
        <div className={`max-w-[76%] ${mine ? "items-end" : ""}`}>
          {!mine && !grouped && <p className="mb-0.5 ml-1 text-[11px] font-semibold text-ink-faint">{m.name}</p>}
          <span
            className={`block rounded-2xl px-3.5 py-2 text-[15px] leading-snug ${
              mine ? "rounded-br-md bg-mint text-white" : "rounded-bl-md border border-line bg-surface text-ink"
            }`}
            style={mine ? { boxShadow: "var(--shadow-mint)" } : undefined}
          >
            {m.text}
          </span>
        </div>
      </motion.div>,
    );
  });

  return (
    <div className="theme-day flex h-dvh flex-col bg-bg text-ink">
      <header className="border-b border-line bg-surface/85 px-3 py-2.5 backdrop-blur-xl pt-[max(0.625rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/meet/vibes")} className="press grid size-9 place-items-center rounded-full text-ink-soft" aria-label="Back to vibes">
            <ArrowLeft size={20} />
          </button>
          <span className="grid size-9 place-items-center rounded-xl bg-mint-soft text-mint-deep">
            <Radio size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-semibold leading-tight text-ink">{room.title}</p>
            <p className="truncate text-[11px] text-ink-faint">
              {room.topic}
              {room.neighborhood ? ` · ${room.neighborhood}` : ""}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-mint-soft px-2.5 py-1 text-[11px] font-semibold text-mint-deep">
            <span className="relative flex size-1.5">
              <span className="pulse-ring absolute inline-flex size-full rounded-full bg-mint-deep" />
              <span className="relative inline-flex size-1.5 rounded-full bg-mint-deep" />
            </span>
            <Tick n={room.live} /> live
          </span>
        </div>

        {room.live > 0 && (
          <div className="mt-2 flex items-center gap-2 pl-12">
            <div className="flex -space-x-2">
              <AnimatePresence initial={false}>
                {inRoom && (
                  <motion.span
                    key="me"
                    initial={{ opacity: 0, x: reduce ? 0 : -12, scale: reduce ? 1 : 0.85 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ duration: 0.3, ease: EASE }}
                    className="relative z-10 grid size-6 place-items-center overflow-hidden rounded-full border-2 border-surface bg-mint-soft ring-2 ring-mint"
                  >
                    {myPhoto && <img src={myPhoto} alt="You" className="size-full object-cover" />}
                  </motion.span>
                )}
              </AnimatePresence>
              {Array.from({ length: seats }, (_, k) => (
                <img
                  key={k}
                  src={portraitFor(`${id}-s${k}`)}
                  alt=""
                  className="pop-in size-6 rounded-full border-2 border-surface object-cover"
                  style={{ animationDelay: `${80 + k * 60}ms` }}
                />
              ))}
            </div>
            <p className="text-[11px] text-ink-soft">
              {inRoom ? "You and " : ""}
              <span className="font-semibold text-ink">{others}</span> {inRoom ? (others === 1 ? "other is" : "others are") : "here now"}
              {inRoom ? " here" : ""}
            </p>
          </div>
        )}
      </header>

      <div className="flex flex-1 flex-col overflow-y-auto px-4 py-4">
        {room.messages.length === 0 && (
          <div className="rise grid flex-1 place-items-center text-center">
            <div>
              <span className="relative mx-auto grid size-14 place-items-center">
                <span className="relative grid size-14 place-items-center rounded-full bg-mint-soft text-mint-deep">
                  <Radio size={26} />
                </span>
              </span>
              <p className="mt-3 font-display text-lg font-semibold text-ink">You are early</p>
              <p className="mt-1 text-sm text-ink-soft">Be the first to say something in {room.title}.</p>
            </div>
          </div>
        )}
        {/* mt-auto keeps a short conversation anchored above the composer, like any chat */}
        <div className="mt-auto space-y-3">
          <AnimatePresence initial={false}>{timeline}</AnimatePresence>
        </div>
        <div ref={endRef} />
      </div>

      <div className="border-t border-line bg-surface px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder={inRoom ? "Say something to the room" : "Say hi to join the room"}
            className="h-11 flex-1 rounded-full border border-line-strong bg-bg-2 px-4 text-[15px] text-ink outline-none transition-colors duration-150 placeholder:text-ink-faint focus:border-mint"
          />
          <button
            onClick={send}
            disabled={!text.trim()}
            className="press grid size-11 shrink-0 place-items-center rounded-full bg-mint text-white transition-opacity duration-150 disabled:opacity-40"
            aria-label="Send"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
