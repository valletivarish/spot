"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Send, Radio } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import { Avatars, LiveDot, Tick } from "@/components/ui";
import { RetryCard } from "@/components/RetryCard";
import { haptic } from "@/lib/haptics";

type Msg = { id: string; fromId: string; name: string; photo: string; text: string };
type Room = { meId: string; title: string; topic: string; neighborhood: string; live: number; faces?: string[]; messages: Msg[] };

const EASE = [0.23, 1, 0.32, 1] as const;
const POLL_MS = 5000;

export default function VibeRoom() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [room, setRoom] = useState<Room | null>(null);
  const [missing, setMissing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [sendErr, setSendErr] = useState("");
  const [text, setText] = useState("");
  const [myPhoto, setMyPhoto] = useState("");
  // Index of your first message this visit, for the "you joined" marker (the list is append-only).
  const [joinedAt, setJoinedAt] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const forceScroll = useRef(true);
  const firstScroll = useRef(true);
  // Messages sent but not yet seen in a server copy; kept across polls so they never flicker out.
  const pending = useRef<Msg[]>([]);

  const load = useCallback(() => {
    return fetch(`/api/meet/vibes/${id}`)
      .then((r) => {
        if (r.status === 404 || r.status === 400) setMissing(true);
        else if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d: Room & { error?: string }) => {
        setLoadFailed(false);
        if (d.error) return;
        const seen = new Set(d.messages.map((m) => m.id));
        pending.current = pending.current.filter((m) => !seen.has(m.id));
        setRoom({ ...d, messages: [...d.messages, ...pending.current] });
      })
      .catch(() => setLoadFailed(true));
  }, [id]);

  // Poll while the tab is visible; catch up immediately when it comes back.
  useEffect(() => {
    load();
    const t = setInterval(() => !document.hidden && load(), POLL_MS);
    const onVis = () => !document.hidden && load();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [load]);

  useEffect(() => {
    fetch("/api/me/profile").then((r) => r.json()).then((d) => d?.photo && setMyPhoto(d.photo)).catch(() => {});
  }, []);

  // Follow new messages only if you were already at the bottom (or just sent one).
  const count = room?.messages.length ?? 0;
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !count) return;
    if (forceScroll.current || atBottom.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: firstScroll.current || reduce ? "auto" : "smooth" });
      forceScroll.current = false;
      firstScroll.current = false;
    }
  }, [count, reduce]);

  function onScroll() {
    const el = scrollRef.current;
    if (el) atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  const inRoom = !!room && (joinedAt !== null || room.messages.some((m) => m.fromId === room.meId));

  async function send() {
    const body = text.trim();
    if (!body || !room) return;
    haptic("tap", "send");
    setText("");
    const msg: Msg = { id: `tmp-${Date.now()}`, fromId: room.meId, name: "You", photo: "", text: body };
    pending.current.push(msg);
    forceScroll.current = true;
    // Posting is what puts you in the room server-side, so the first post bumps the live count.
    if (!inRoom) setJoinedAt(room.messages.length);
    setRoom({ ...room, live: room.live + (inRoom ? 0 : 1), messages: [...room.messages, msg] });
    const r = await fetch(`/api/meet/vibes/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: body }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (!r?.ok || !d?.id) {
      // take it back out and give the text back, so nothing looks sent that wasn't
      pending.current = pending.current.filter((m) => m !== msg);
      setRoom((cur) => cur && { ...cur, messages: cur.messages.filter((m) => m !== msg) });
      setText((cur) => cur || body);
      setSendErr(typeof d?.error === "string" && d.error.length < 120 ? d.error : r ? "Couldn't send that. Try again" : "No connection. Try again");
      haptic("warning");
      return;
    }
    setSendErr("");
    // Swap in the real id so the next poll recognises this message instead of adding it twice.
    msg.id = d.id;
    load();
  }

  if (!room && missing) {
    return (
      <main className="theme-day flex h-dvh flex-col items-center justify-center bg-bg px-6 text-center">
        <h1 className="font-display text-xl font-semibold text-ink">This room has closed</h1>
        <p className="mt-1 max-w-[28ch] text-[14px] text-ink-soft">A room closes once nobody has been active in it for a while. Others may be open right now.</p>
        <Link href="/meet/nearby?tab=rooms" className="press mt-5 rounded-full bg-mint px-5 py-2.5 text-[14px] font-semibold text-white">
          See live rooms
        </Link>
      </main>
    );
  }

  if (!room && loadFailed) {
    return (
      <main className="theme-day flex h-dvh flex-col items-center justify-center bg-bg px-6">
        <RetryCard title="Couldn't load this room" className="w-full max-w-[360px]" onRetry={() => { setLoadFailed(false); load(); }} />
      </main>
    );
  }

  if (!room) {
    return (
      <main role="status" aria-label="Loading" className="theme-day flex h-dvh flex-col bg-bg">
        <div className="bg-mint px-4 pb-12 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Skeleton className="size-10 rounded-full bg-white/20" />
          <Skeleton className="mt-5 h-8 w-3/5 bg-white/20" />
          <Skeleton className="mt-2 h-4 w-2/5 bg-white/20" />
        </div>
        <div className="-mt-6 flex-1 space-y-4 rounded-t-[32px] bg-bg px-4 py-6">
          <Skeleton className="h-10 w-3/5 rounded-2xl" />
          <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
          <Skeleton className="h-14 w-2/3 rounded-2xl" />
        </div>
      </main>
    );
  }

  const others = Math.max(0, room.live - (inRoom ? 1 : 0));
  const faces = [...(inRoom && myPhoto ? [myPhoto] : []), ...(room.faces ?? [])];

  return (
    <main className="theme-day flex h-dvh flex-col bg-bg text-ink">
      <header className="relative shrink-0 overflow-hidden bg-mint px-4 pb-12 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_120%_at_100%_0%,rgba(5,60,32,0.35),transparent_60%)]" />
        <div className="relative flex items-center justify-between">
          <button
            onClick={() => router.push("/meet/nearby?tab=rooms")}
            className="press grid size-10 place-items-center rounded-full bg-black/25 backdrop-blur"
            aria-label="Back to Nearby"
          >
            <ArrowLeft size={20} />
          </button>
          <span className="inline-flex items-center gap-2 rounded-full bg-black/25 px-3 py-1.5 text-[13px] font-semibold backdrop-blur">
            <LiveDot className="bg-white" />
            <span>
              <Tick n={room.live} /> active
            </span>
          </span>
        </div>
        <h1 className="relative mt-5 font-display text-[30px] font-semibold leading-[1.05] text-balance">{room.title}</h1>
        <p className="relative mt-1 truncate text-[14px] text-white">
          {room.topic}
          {room.neighborhood ? ` · ${room.neighborhood}` : ""}
        </p>
        {faces.length > 0 && (
          <div className="relative mt-4 flex items-center gap-2.5">
            <Avatars photos={faces} max={6} size={30} ring="ring-mint" />
            <p className="text-[13px] text-white">
              {inRoom ? (
                <>
                  You and <Tick n={others} className="font-semibold text-white" /> {others === 1 ? "other" : "others"}
                </>
              ) : others === 0 ? (
                "Nobody talking right now"
              ) : (
                <>
                  <Tick n={others} className="font-semibold text-white" /> talking now
                </>
              )}
            </p>
          </div>
        )}
      </header>

      <div className="relative -mt-8 flex min-h-0 flex-1 flex-col rounded-t-[32px] bg-bg" style={{ boxShadow: "0 -8px 24px -12px rgba(18,40,28,0.25)" }}>
        <div ref={scrollRef} onScroll={onScroll} className="flex flex-1 flex-col overflow-y-auto px-4 pb-4 pt-6">
          {room.messages.length === 0 && (
            <div className="rise grid flex-1 place-items-center text-center">
              <div>
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
                  <Radio size={24} />
                </span>
                <p className="mt-3 font-display text-lg font-semibold text-ink">Quiet so far</p>
                <p className="mt-1 text-sm text-ink-soft">Say hi. Someone has to go first</p>
              </div>
            </div>
          )}
          {/* mt-auto keeps a short conversation anchored above the composer, like any chat */}
          <div className="mt-auto space-y-3">
            <AnimatePresence initial={false}>
              {room.messages.flatMap((m, i) => {
                const mine = m.fromId === room.meId;
                const prev = room.messages[i - 1];
                const grouped = !!prev && prev.fromId === m.fromId;
                const out = [];
                if (i === joinedAt) {
                  out.push(
                    <motion.div
                      key="joined"
                      initial={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3, ease: EASE }}
                      className="flex justify-center"
                    >
                      <span className="rounded-full bg-mint-soft px-3 py-1 text-[12px] font-semibold text-mint-deep">You joined the room</span>
                    </motion.div>,
                  );
                }
                out.push(
                  // Keyed by index: the list is append-only, so a sent bubble keeps its key when the server copy replaces it.
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: reduce ? 0 : 10, scale: reduce ? 1 : 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.26, ease: EASE }}
                    style={{ transformOrigin: mine ? "bottom right" : "bottom left" }}
                    className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"} ${grouped ? "-mt-1.5" : ""}`}
                  >
                    {!mine &&
                      (m.photo && !grouped ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.photo} alt="" className="size-8 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="w-8 shrink-0" />
                      ))}
                    <div className="max-w-[76%]">
                      {!mine && !grouped && <p className="mb-0.5 ml-1 text-[12px] font-semibold text-ink-soft">{m.name}</p>}
                      <span
                        className={`block rounded-[20px] px-3.5 py-2 text-[15px] leading-snug ${
                          mine ? "rounded-br-md bg-mint text-white" : "rounded-bl-md bg-surface text-ink"
                        }`}
                        style={{ boxShadow: mine ? "var(--shadow-mint)" : "var(--shadow-card)" }}
                      >
                        {m.text}
                      </span>
                    </div>
                  </motion.div>,
                );
                return out;
              })}
            </AnimatePresence>
          </div>
        </div>

        <div className="shrink-0 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
          {sendErr && <p role="alert" className="px-3 pb-1.5 text-[12.5px] font-semibold text-rose">{sendErr}</p>}
          <div className="flex items-center gap-2 rounded-full bg-surface p-1.5 pl-4" style={{ boxShadow: "var(--shadow-pop)" }}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder={inRoom ? "Say something to the room" : "Say hi to join the room"}
              aria-label="Message"
              className="h-10 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-faint"
            />
            <button
              onClick={send}
              disabled={!text.trim()}
              className="press grid size-10 shrink-0 place-items-center rounded-full bg-mint text-white transition-opacity duration-150 disabled:opacity-40"
              aria-label="Send"
            >
              <Send size={17} />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
