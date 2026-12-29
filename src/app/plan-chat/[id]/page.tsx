"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, Flag, Lock, Megaphone, MessageCircleOff, MessagesSquare, Send, Settings2, ShieldCheck, Trash2, VolumeX, Volume2 } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import { Avatars, WhenChip } from "@/components/ui";
import { haptic } from "@/lib/haptics";
import { RetryCard } from "@/components/RetryCard";
import { useDialog } from "@/components/useDialog";
import { MODE_LABEL, REASON_LABEL, REPORT_REASONS, type ChatMode, type ReportReason } from "@/lib/planChat";

type Msg = { id: string; fromId: string; system: boolean; name: string; photo: string; host: boolean; text: string; createdAt: string; removed?: boolean; flagged?: boolean };
type Who = { id: string; name: string };
type Room = {
  meId: string;
  isHost: boolean;
  mode: ChatMode;
  canPost: boolean;
  silencedMe: boolean;
  muted: Who[];
  silenced: Who[];
  womenOnly: boolean;
  plan: { id: string; title: string; startAt: string; durationMins: number; cover: string; going: number; faces: string[] };
  messages: Msg[];
};

const EASE = [0.23, 1, 0.32, 1] as const;
// Live updates arrive over Server-Sent Events; this slow refresh only covers a dropped connection.
const SAFETY_REFRESH_MS = 20000;

const MODES: { mode: ChatMode; title: string; sub: string; Icon: typeof Megaphone }[] = [
  { mode: "everyone", title: "Everyone going", sub: "Anyone in the plan can chat", Icon: MessagesSquare },
  { mode: "host", title: "Only me", sub: "Announcements: you post, everyone reads", Icon: Megaphone },
  { mode: "off", title: "Off", sub: "No chat for this plan", Icon: MessageCircleOff },
];

export default function PlanChat() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [room, setRoom] = useState<Room | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [text, setText] = useState("");
  const [sendErr, setSendErr] = useState("");
  const [settings, setSettings] = useState(false);
  const [act, setAct] = useState<Msg | null>(null); // the message whose actions are open
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const firstScroll = useRef(true);
  const pending = useRef<Msg[]>([]);
  const closeAct = useCallback(() => (setAct(null), setReporting(false)), []);
  const actBox = useDialog(closeAct, !!act);
  const setBox = useDialog(() => setSettings(false), settings);

  const load = useCallback(() => {
    return fetch(`/api/meet/plans/${id}/chat`)
      .then(async (r) => {
        if (!r.ok && ![403, 404, 410].includes(r.status)) throw new Error();
        const d = await r.json();
        if (!r.ok) return setBlocked(d?.error ?? "This chat isn't available");
        setLoadFailed(false);
        const seen = new Set((d.messages as Msg[]).map((m) => m.id));
        pending.current = pending.current.filter((m) => !seen.has(m.id));
        setRoom({ ...d, messages: [...d.messages, ...pending.current] });
      })
      .catch(() => setLoadFailed(true));
  }, [id]);

  useEffect(() => {
    load();
    const t = setInterval(() => !document.hidden && load(), SAFETY_REFRESH_MS);
    const onVis = () => !document.hidden && load();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [load]);

  // the live stream opens only once the room has loaded; the server pings "changed" the moment someone posts
  const loaded = !!room;
  useEffect(() => {
    if (!loaded || typeof EventSource === "undefined") return;
    const live = new EventSource(`/api/meet/plans/${id}/chat/live`);
    live.addEventListener("changed", () => load());
    return () => live.close();
  }, [loaded, load, id]);

  const count = room?.messages.length ?? 0;
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !count) return;
    if (firstScroll.current || atBottom.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: firstScroll.current || reduce ? "auto" : "smooth" });
      firstScroll.current = false;
    }
  }, [count, reduce]);

  function onScroll() {
    const el = scrollRef.current;
    if (el) atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  async function send() {
    const body = text.trim();
    if (!body || !room?.canPost) return;
    haptic("tap", "send");
    setText("");
    const msg: Msg = { id: `tmp-${Date.now()}`, fromId: room.meId, system: false, name: "You", photo: "", host: room.isHost, text: body, createdAt: new Date().toISOString() };
    pending.current.push(msg);
    atBottom.current = true;
    setRoom({ ...room, messages: [...room.messages, msg] });
    const r = await fetch(`/api/meet/plans/${id}/chat`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: body }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (!r?.ok || !d?.id) {
      pending.current = pending.current.filter((m) => m !== msg);
      setRoom((cur) => cur && { ...cur, messages: cur.messages.filter((m) => m !== msg) });
      setText(body);
      setSendErr(d?.error ?? (r ? "Couldn't send that. Try again" : "No connection. Try again"));
      haptic("warning");
      load();
      return;
    }
    setSendErr("");
    msg.id = d.id;
    load();
  }

  async function setMode(mode: ChatMode) {
    if (!room || mode === room.mode) return setSettings(false);
    haptic("tick");
    setSettings(false);
    const before = room;
    setRoom({ ...room, mode, canPost: mode !== "off" });
    const r = await fetch(`/api/meet/plans/${id}/chat`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode }) }).catch(() => null);
    if (!r?.ok) {
      setRoom(before);
      setSendErr("Couldn't change the setting. Try again");
    }
    load();
  }

  async function moderate(action: string, extra: Record<string, string>, done: string) {
    setAct(null);
    setReporting(false);
    const r = await fetch(`/api/meet/plans/${id}/chat/moderate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (!r?.ok) {
      haptic("warning");
      setSendErr(d?.error ?? "Couldn't do that. Try again");
      return;
    }
    haptic("success");
    setNote(done);
    setTimeout(() => setNote(""), 3200);
    load();
  }

  if (blocked && !room) {
    return (
      <main className="theme-day flex h-dvh flex-col items-center justify-center bg-bg px-6 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
          <Lock size={24} />
        </span>
        <h1 className="mt-4 font-display text-xl font-semibold text-ink">{blocked}</h1>
        <p className="mt-1 max-w-[30ch] text-[14px] text-ink-soft">Only people going to the plan can read its chat.</p>
        <Link href={`/meet/plans/${id}`} className="press mt-5 rounded-full bg-mint px-5 py-2.5 text-[14px] font-semibold text-white">
          Back to the plan
        </Link>
      </main>
    );
  }

  if (!room && loadFailed) {
    return (
      <main className="theme-day flex h-dvh flex-col items-center justify-center bg-bg px-6">
        <RetryCard title="Couldn't load this chat" className="w-full max-w-[360px]" onRetry={() => { setLoadFailed(false); load(); }} />
      </main>
    );
  }

  if (!room) {
    return (
      <main role="status" aria-label="Loading" className="theme-day flex h-dvh flex-col bg-bg">
        <div className="bg-hero px-4 pb-12 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Skeleton className="size-10 rounded-full bg-white/20" />
          <Skeleton className="mt-5 h-8 w-3/5 bg-white/20" />
          <Skeleton className="mt-2 h-4 w-2/5 bg-white/20" />
        </div>
        <div className="-mt-6 flex-1 space-y-4 rounded-t-[32px] bg-bg px-4 py-6">
          <Skeleton className="h-10 w-3/5 rounded-2xl" />
          <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
        </div>
      </main>
    );
  }

  const { plan } = room;
  const placeholder = room.canPost ? (room.mode === "host" ? "Post an update for everyone going" : "Message everyone going") : "";
  const lockedWhy = room.silencedMe ? "The host stopped you posting here" : room.mode === "off" ? "The host turned this chat off" : "Only the host can post here";
  const actFirst = act?.name.split(" ")[0] ?? "";
  const actSilenced = !!act && room.silenced.some((s) => s.id === act.fromId);

  return (
    <main className="theme-day flex h-dvh flex-col bg-bg text-ink">
      <header className="relative shrink-0 overflow-hidden bg-hero px-4 pb-12 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={plan.cover} alt="" className="absolute inset-0 size-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-t from-hero via-hero/70 to-hero/30" />
        <div className="relative flex items-center justify-between">
          <button
            onClick={() => (window.history.length > 1 ? router.back() : router.push(`/meet/plans/${id}`))}
            className="press grid size-10 place-items-center rounded-full bg-white/15 backdrop-blur"
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>
          {room.isHost ? (
            <button
              onClick={() => setSettings(true)}
              className="press flex h-10 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-[13px] font-semibold backdrop-blur"
              aria-label="Chat settings"
            >
              <Settings2 size={16} /> Chat settings
            </button>
          ) : (
            <span className="rounded-full bg-white/15 px-3 py-1.5 text-[12.5px] font-semibold backdrop-blur">{MODE_LABEL[room.mode]}</span>
          )}
        </div>
        <Link href={`/meet/plans/${id}`} className="relative mt-5 block">
          <WhenChip start={plan.startAt} durationMins={plan.durationMins} />
          <h1 className="mt-2 font-display text-[28px] font-semibold leading-[1.05] text-balance">{plan.title}</h1>
        </Link>
        <div className="relative mt-3 flex items-center gap-2.5">
          {plan.faces.length > 0 && <Avatars photos={plan.faces} total={plan.going} max={5} size={28} ring="ring-hero" />}
          <p className="text-[13px] text-white/80">
            {plan.going} going{room.isHost ? " · you're hosting" : ""}
          </p>
        </div>
      </header>

      <div className="relative -mt-8 flex min-h-0 flex-1 flex-col rounded-t-[32px] bg-bg" style={{ boxShadow: "0 -8px 24px -12px rgba(18,40,28,0.25)" }}>
        <div ref={scrollRef} onScroll={onScroll} className="flex flex-1 flex-col overflow-y-auto px-4 pb-4 pt-6">
          {room.messages.length === 0 && (
            <div className="rise grid flex-1 place-items-center text-center">
              <div>
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
                  <MessagesSquare size={24} />
                </span>
                <p className="mt-3 font-display text-lg font-semibold text-ink">{room.mode === "off" ? "Chat is off" : "Break the ice"}</p>
                <p className="mx-auto mt-1 max-w-[30ch] text-sm text-ink-soft">
                  {room.mode === "off"
                    ? "The host decided this plan doesn't need a chat."
                    : room.mode === "host"
                      ? "Updates from the host land here: meeting point, changes, what to bring."
                      : "Sort out where to meet, who's bringing what, or say you're running late."}
                </p>
              </div>
            </div>
          )}
          {room.womenOnly && (
            <p className="mb-4 flex items-start gap-2 rounded-2xl bg-mint-soft px-3.5 py-2.5 text-[12.5px] leading-snug text-ink">
              <ShieldCheck size={16} className="mt-px shrink-0 text-mint-deep" />
              <span>
                <b className="font-semibold">Women-only plan.</b> Meet somewhere public, share the plan with a friend, and tap any message to report it.
              </span>
            </p>
          )}
          <div className="mt-auto space-y-3">
            <AnimatePresence initial={false}>
              {room.messages.map((m, i) => {
                if (m.system)
                  return (
                    <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-center">
                      <span className="rounded-full bg-surface-2 px-3 py-1 text-[12px] font-semibold text-ink-soft">{m.text}</span>
                    </motion.div>
                  );
                const mine = m.fromId === room.meId;
                const prev = room.messages[i - 1];
                const grouped = !!prev && !prev.system && prev.fromId === m.fromId;
                return (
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
                      {!mine && !grouped && (
                        <p className="mb-0.5 ml-1 flex items-center gap-1.5 text-[12px] font-semibold text-ink-soft">
                          {m.name.split(" ")[0]}
                          {m.host && <span className="rounded-full bg-mint-soft px-1.5 py-px text-[11px] font-semibold text-mint-deep">Host</span>}
                        </p>
                      )}
                      {m.removed ? (
                        <span className="block rounded-[20px] border border-dashed border-line-strong px-3.5 py-2 text-[13.5px] italic text-ink-faint">
                          Message removed by the host
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={mine || m.id.startsWith("tmp-")}
                          onClick={() => (haptic("tick"), setAct(m))}
                          aria-label={mine ? undefined : `Message from ${m.name}. Tap for options`}
                          className={`block w-full rounded-[20px] px-3.5 py-2 text-left text-[15px] leading-snug ${mine ? "rounded-br-md bg-mint text-white" : "press rounded-bl-md bg-surface text-ink"} ${m.flagged ? "ring-2 ring-rose/50" : ""}`}
                          style={{ boxShadow: mine ? "var(--shadow-mint)" : "var(--shadow-card)" }}
                        >
                          {m.text}
                          {m.flagged && <span className="mt-1 block text-[11px] font-semibold text-rose">Reported by several people, hidden from others</span>}
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        <div className="shrink-0 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
          {note && <p role="status" className="px-3 pb-1.5 text-[12.5px] font-semibold text-mint-deep">{note}</p>}
          {room.muted.length > 0 && (
            <p className="flex flex-wrap items-center gap-1.5 px-3 pb-2 text-[12px] text-ink-faint">
              <VolumeX size={13} /> Muted:
              {room.muted.map((u) => (
                <button key={u.id} onClick={() => moderate("unmute", { userId: u.id }, `${u.name} unmuted`)} className="press rounded-full bg-surface-2 px-2 py-0.5 font-semibold text-ink-soft">
                  {u.name} · Unmute
                </button>
              ))}
            </p>
          )}
          {sendErr && <p role="alert" className="px-3 pb-1.5 text-[12.5px] font-semibold text-rose">{sendErr}</p>}
          {room.canPost ? (
            <div className="flex items-center gap-2 rounded-full bg-surface p-1.5 pl-4" style={{ boxShadow: "var(--shadow-pop)" }}>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder={placeholder}
                aria-label="Message"
                maxLength={1000}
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
          ) : (
            <p className="flex items-center justify-center gap-2 rounded-full bg-surface-2 py-3.5 text-[13.5px] font-semibold text-ink-soft">
              <Lock size={15} /> {lockedWhy}
            </p>
          )}
        </div>
      </div>

      <AnimatePresence>
        {act && (
          <>
            <motion.button
              key="act-scrim"
              aria-label="Close"
              className="fixed inset-0 z-40 bg-black/35"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeAct}
            />
            <motion.div
              key="act-sheet"
              ref={actBox}
              role="dialog"
              aria-modal="true"
              aria-label={`Options for ${actFirst}'s message`}
              className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[440px] rounded-t-[28px] bg-bg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
              initial={{ y: reduce ? 0 : "100%" }}
              animate={{ y: 0 }}
              exit={{ y: reduce ? 0 : "100%" }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.1 }}
            >
              <span aria-hidden className="mx-auto mb-3 block h-1 w-10 rounded-full bg-line-strong" />
              <p className="line-clamp-2 rounded-2xl bg-surface-2 px-3.5 py-2.5 text-[14px] text-ink-soft">
                <b className="font-semibold text-ink">{actFirst}:</b> {act.text}
              </p>
              {reporting ? (
                <div className="mt-3 space-y-2">
                  <p className="px-1 text-[13px] text-ink-soft">What&apos;s wrong with it? {actFirst} won&apos;t know who reported it.</p>
                  {REPORT_REASONS.map((r: ReportReason) => (
                    <button key={r} onClick={() => moderate("report", { messageId: act.id, reason: r }, "Reported. Thanks for keeping it friendly.")} className="press flex w-full items-center rounded-2xl border border-line bg-surface p-3.5 text-left text-[15px] font-semibold text-ink">
                      {REASON_LABEL[r]}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-3 space-y-2">
                  <SheetRow Icon={Flag} tone="rose" title="Report message" sub="It disappears for you; enough reports hide it for everyone" onClick={() => setReporting(true)} />
                  <SheetRow Icon={VolumeX} title={`Mute ${actFirst}`} sub="Hide their messages in this chat, just for you" onClick={() => moderate("mute", { userId: act.fromId }, `${actFirst} muted`)} />
                  {room.isHost && (
                    <>
                      <SheetRow Icon={Trash2} tone="rose" title="Remove message" sub="Everyone sees it was removed by the host" onClick={() => moderate("remove", { messageId: act.id }, "Message removed")} />
                      <SheetRow
                        Icon={actSilenced ? Volume2 : Lock}
                        title={actSilenced ? `Let ${actFirst} post again` : `Stop ${actFirst} posting`}
                        sub={actSilenced ? "They can chat again" : "They can still read and still go to the plan"}
                        onClick={() => moderate(actSilenced ? "unsilence" : "silence", { userId: act.fromId }, actSilenced ? `${actFirst} can post again` : `${actFirst} can't post now`)}
                      />
                    </>
                  )}
                </div>
              )}
            </motion.div>
          </>
        )}
        {settings && (
          <>
            <motion.button
              key="scrim"
              aria-label="Close chat settings"
              className="fixed inset-0 z-40 bg-black/35"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSettings(false)}
            />
            <motion.div
              key="sheet"
              ref={setBox}
              role="dialog"
              aria-modal="true"
              aria-label="Who can post in this chat"
              className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[440px] rounded-t-[28px] bg-bg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
              initial={{ y: reduce ? 0 : "100%" }}
              animate={{ y: 0 }}
              exit={{ y: reduce ? 0 : "100%" }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.1 }}
            >
              <span aria-hidden className="mx-auto mb-3 block h-1 w-10 rounded-full bg-line-strong" />
              <h2 className="px-1 font-display text-[20px] font-semibold text-ink">Who can post?</h2>
              <p className="px-1 text-[13px] text-ink-soft">Only people going to the plan can read the chat.</p>
              <div className="mt-3 space-y-2">
                {MODES.map(({ mode, title, sub, Icon }) => {
                  const on = room.mode === mode;
                  return (
                    <button
                      key={mode}
                      onClick={() => setMode(mode)}
                      aria-pressed={on}
                      className={`press flex w-full items-center gap-3 rounded-2xl border p-3 text-left ${on ? "border-mint bg-mint-soft" : "border-line bg-surface"}`}
                    >
                      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${on ? "bg-mint text-white" : "bg-surface-2 text-ink-soft"}`}>
                        <Icon size={18} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold text-ink">{title}</span>
                        <span className="block text-[12.5px] text-ink-soft">{sub}</span>
                      </span>
                      {on && <Check size={18} className="shrink-0 text-mint-deep" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </main>
  );
}

function SheetRow({ Icon, title, sub, onClick, tone }: { Icon: typeof Flag; title: string; sub: string; onClick: () => void; tone?: "rose" }) {
  return (
    <button onClick={onClick} className="press flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone === "rose" ? "bg-rose-soft text-rose" : "bg-surface-2 text-ink-soft"}`}>
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] font-semibold ${tone === "rose" ? "text-rose" : "text-ink"}`}>{title}</span>
        <span className="block text-[12.5px] text-ink-soft">{sub}</span>
      </span>
    </button>
  );
}
