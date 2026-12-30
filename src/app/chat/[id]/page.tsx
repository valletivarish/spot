"use client";

import { filmOpener, filmyLines } from "@/lib/adda";
import { useEffect, useRef, useState, useCallback, useSyncExternalStore } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { CallScreen, type CallSignal, type CallStart } from "@/components/CallScreen";
import Link from "next/link";
import { REQUEST_MAX, type Gate } from "@/lib/gate";
import { callHint, type CallState } from "@/lib/calls";
import { ArrowLeft, ArrowUp, Phone, Video, MoreVertical, Ban, Flag, Check, MessageCircleOff, HandHeart, Quote, CalendarHeart, RotateCw } from "lucide-react";
import { EveningTicket } from "@/components/Evening";
import { FirstThree } from "@/components/FirstThree";
import type { Evening } from "@/lib/evenings";
import type { Three } from "@/lib/firstThree";
import { DateCard, DatePlanner, type DateInfo, type DatePlace } from "@/components/DateInvite";
import { Skeleton } from "@/components/Skeleton";
import { useDialog } from "@/components/useDialog";
import { haptic } from "@/lib/haptics";

// failed: the send did not go through; the bubble stays so it can be retried
type Msg = { id: string; fromId: string; text: string; createdAt: string; date?: DateInfo; failed?: boolean; call?: { secs: number; video: boolean; missed?: boolean } };
type Data = {
  meId: string;
  kind: "dating" | "friends";
  closed?: boolean;
  gate?: Gate;
  opener?: string;
  film?: string | null;
  evening?: (Evening & { both: boolean }) | null;
  three?: Three | null;
  call?: CallState;
  // deleted: their account is gone (the thread stays readable, nothing new can be sent)
  other: { id: string; name: string; neighborhood: string; photo: string; deleted?: boolean };
  messages: Msg[];
};

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export default function ChatThread() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  // undefined = loading, null = failed or not found
  const [data, setData] = useState<Data | null | undefined>(undefined);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sentN, setSentN] = useState(0);
  const [menu, setMenu] = useState(false);
  // a second step before the big, final actions
  const [confirm, setConfirm] = useState<"block" | "close" | null>(null);
  const [toast, setToast] = useState("");
  // the date planner: closed, or open (optionally starting from a place)
  const [planner, setPlanner] = useState<{ place?: DatePlace; at?: string } | null>(null);
  const menuBox = useDialog(() => setMenu(false), menu);
  const confirmBox = useDialog(() => setConfirm(null), !!confirm);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // follow new messages only while the reader is at the bottom; never yank them out of the history
  const pinnedRef = useRef(true);
  const inFlight = useRef(0);
  const savedIds = useRef(new Set<string>());
  const closing = useRef(false);
  const answering = useRef(false);
  // messages already there on load render in place; only new ones animate in
  const [loadedCount, setLoadedCount] = useState(0);
  const reduce = useReducedMotion();
  // calls: the one on screen (if any), and a channel for the other side's signals to reach it
  const [call, setCall] = useState<CallStart | null>(null);
  const callRef = useRef<CallStart | null>(null);
  useEffect(() => {
    callRef.current = call;
  }, [call]);
  const [callSignals] = useState(() => new EventTarget());

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  }

  async function block() {
    if (!data) return;
    setConfirm(null);
    const r = await fetch("/api/safety/block", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetId: data.other.id, action: "block" }) }).catch(() => null);
    if (!r?.ok) {
      haptic("warning");
      return flash("Couldn't block right now. Try again.");
    }
    haptic("success");
    flash(`${data.other.name.split(" ")[0]} is blocked`);
    setTimeout(() => router.push(data.kind === "friends" ? "/meet" : "/dating/matches"), 900);
  }
  const [reporting, setReporting] = useState(false);
  async function report() {
    if (!data || reporting) return;
    setReporting(true);
    const r = await fetch("/api/safety/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetId: data.other.id, reason: "inappropriate" }) }).catch(() => null);
    setReporting(false);
    setMenu(false);
    if (!r?.ok) {
      haptic("warning");
      const d = await r?.json().catch(() => null);
      return flash(r ? "That didn't go through. Try again." : "You're offline. Try again.");
    }
    flash("Thanks, we will look into it.");
  }

  // "Not feeling it": one tap sends a kind sign-off and closes the chat for both of us
  async function notFeelingIt() {
    if (!data || data.closed) return;
    haptic("tick", "tick");
    setConfirm(null);
    if (closing.current) return;
    closing.current = true;
    const r = await fetch(`/api/chat/${id}/close`, { method: "POST" }).catch(() => null);
    closing.current = false;
    if (!r?.ok) {
      haptic("warning");
      return flash("Couldn't close the chat. Try again.");
    }
    const fresh = await fetch(`/api/chat/${id}`).then((x) => x.json()).catch(() => null);
    if (fresh && !fresh.error) setData(fresh);
    flash("Sent a kind goodbye and closed the chat.");
  }
  function ask(what: "block" | "close") {
    haptic("tick");
    setMenu(false);
    setConfirm(what);
  }

  useEffect(() => {
    fetch(`/api/chat/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.error) {
          setLoadedCount(d.messages.length);
          rememberWorld(d.kind);
          // came from "ask them for this evening": open the planner on it, once
          if (d.evening && new URLSearchParams(location.search).has("plan")) {
            setPlanner(fromEvening(d.evening));
            history.replaceState(null, "", location.pathname);
          }
        }
        setData(d.error ? null : d);
      })
      .catch(() => setData(null));
  }, [id]);

  // new messages arrive live (server-sent events); a slow refresh covers anything missed.
  // Only messages we have not seen are appended.
  const loaded = Boolean(data);
  useEffect(() => {
    if (!loaded) return;
    const refresh = async () => {
      if (document.hidden || inFlight.current) return;
      try {
        const d = await fetch(`/api/chat/${id}`).then((r) => r.json());
        if (d.error || inFlight.current) return;
        setData((cur) => {
          if (!cur) return cur;
          const have = new Set(cur.messages.map((m) => m.id));
          const fresh = (d.messages as Msg[]).filter((m) => !have.has(m.id) && !savedIds.current.has(m.id));
          // date invites change after they are sent (accepted, declined, replaced)
          const status = new Map((d.messages as Msg[]).filter((m) => m.date).map((m) => [m.id, m.date!.status]));
          let moved = false;
          const kept = cur.messages.map((m) => {
            const s = m.date && status.get(m.id);
            if (!s || s === m.date!.status) return m;
            moved = true;
            return { ...m, date: { ...m.date!, status: s } };
          });
          // the call lock can change from my own message too (the one that unlocks calls)
          const sameCall = JSON.stringify(d.call) === JSON.stringify(cur.call);
          const sameThree = JSON.stringify(d.three) === JSON.stringify(cur.three);
          if (!fresh.length && !moved && sameCall && sameThree && Boolean(d.closed) === Boolean(cur.closed) && d.gate === cur.gate) return cur;
          return { ...cur, closed: d.closed, gate: d.gate, call: d.call, three: d.three, messages: [...kept, ...fresh] };
        });
      } catch {}
    };
    const live = new EventSource(`/api/chat/${id}/live`);
    live.addEventListener("changed", refresh);
    live.addEventListener("call", (e) => {
      const sig = JSON.parse((e as MessageEvent).data) as CallSignal;
      // a ring opens the call screen (unless one is already up); everything goes to it
      if (sig.type === "ring" && !callRef.current) {
        haptic("success");
        callRef.current = { dir: "in", video: sig.video };
        setCall(callRef.current);
      } else if (sig.type === "ring") {
        // already in a call: tell the caller, so they are not left ringing
        fetch(`/api/chat/${id}/call`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: "busy", video: sig.video }) }).catch(() => {});
        return;
      }
      callSignals.dispatchEvent(new CustomEvent("signal", { detail: sig }));
    });
    const t = setInterval(refresh, 20000);
    return () => {
      live.close();
      clearInterval(t);
    };
  }, [id, loaded, callSignals]);

  const count = data?.messages.length ?? 0;
  const lastMine = data ? data.messages[count - 1]?.fromId === data.meId : false;
  useEffect(() => {
    // jump to the bottom on first paint, glide for new messages if the reader is there (or just sent one)
    if (!pinnedRef.current && !lastMine) return;
    endRef.current?.scrollIntoView({ behavior: count > loadedCount ? "smooth" : "auto" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs only when the message count changes
  }, [count]);

  // POST one message; on any failure the bubble stays, marked "Not sent", and the send sound is swapped for a warning
  const deliver = useCallback(
    async (tmpId: string, body: string) => {
      inFlight.current++;
      setSending(true);
      let saved: Msg | null = null;
      try {
        const r = await fetch(`/api/chat/${id}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: body }),
        });
        const d = await r.json().catch(() => null);
        if (r.ok && d?.id) saved = d;
        else {
          flash(d?.message || (r.status === 409 && d?.error === "closed" ? "This chat is closed." : r.status === 401 ? "You're signed out. Sign in again to send." : "Couldn't send. Tap the message to try again."));
          // the thread changed under us (closed, request answered): show its real state
          if (r.status === 409) fetch(`/api/chat/${id}`).then((x) => x.json()).then((f) => !f.error && setData((cur) => (cur ? { ...cur, closed: f.closed, gate: f.gate, call: f.call } : cur))).catch(() => {});
        }
      } catch {
        flash("You're offline. Tap the message to try again.");
      }
      if (saved) {
        haptic("tap", "send");
        savedIds.current.add(String(saved.id));
      } else haptic("warning");
      // keep the optimistic id as the React key so the bubble does not remount and re-animate
      setData((cur) =>
        cur
          ? { ...cur, gate: saved && cur.gate === "new" ? "sent" : cur.gate, messages: cur.messages.map((m) => (m.id === tmpId ? (saved ? { ...saved, id: m.id } : { ...m, failed: true }) : m)) }
          : cur
      );
      inFlight.current--;
      setSending(false);
    },
    [id]
  );

  const send = useCallback(async () => {
    const body = text.trim();
    if (!body || !data) return;
    setSentN((n) => n + 1);
    setText("");
    const optimistic: Msg = { id: `tmp-${Date.now()}`, fromId: data.meId, text: body, createdAt: new Date().toISOString() };
    setData({ ...data, messages: [...data.messages, optimistic] });
    await deliver(optimistic.id, body);
  }, [text, data, deliver]);

  function retry(m: Msg) {
    if (sending) return;
    setData((cur) => (cur ? { ...cur, messages: cur.messages.map((x) => (x.id === m.id ? { ...x, failed: false } : x)) } : cur));
    deliver(m.id, m.text);
  }

  async function answerRequest(action: "accept" | "decline") {
    if (answering.current) return;
    answering.current = true;
    const r = await fetch(`/api/chat/${id}/request`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action }) }).catch(() => null);
    answering.current = false;
    if (!r?.ok) {
      haptic("warning");
      return flash("That didn't go through. Try again.");
    }
    haptic(action === "accept" ? "success" : "tick");
    if (action === "decline") return router.push("/meet/chats");
    setData((cur) => (cur ? { ...cur, gate: "open" } : cur));
  }

  async function answer(m: Msg, action: "accept" | "decline") {
    if (answering.current) return;
    answering.current = true;
    const r = await fetch(`/api/chat/${id}/date`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messageId: m.id, action }),
    }).catch(() => null);
    const d = await r?.json().catch(() => null);
    answering.current = false;
    if (!r?.ok || !d?.date) {
      haptic("warning");
      return flash(d?.error && r?.status !== 500 && /\s/.test(String(d.error)) ? d.error : r ? "That didn't go through. Try again." : "You're offline. Try again.");
    }
    if (action === "accept") haptic("success", "match");
    else haptic("tap");
    if (d?.date) setData((cur) => (cur ? { ...cur, messages: cur.messages.map((x) => (x.id === m.id ? { ...x, date: d.date } : x)) } : cur));
  }

  if (data === undefined) return <ThreadSkeleton />;

  if (data === null) {
    return (
      <main className="theme-day grid h-dvh place-items-center bg-bg px-8 text-center text-ink">
        <div className="rise">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-surface-2 text-ink-soft">
            <MessageCircleOff size={24} />
          </span>
          <h1 className="mt-4 font-display text-xl font-semibold">This chat is unavailable</h1>
          <p className="mt-1.5 text-sm text-ink-soft">It may have been removed, or the link is wrong.</p>
          <button onClick={() => router.back()} className="press mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-bg">Go back</button>
        </div>
      </main>
    );
  }

  const friends = data.kind === "friends";
  const gone = Boolean(data.other.deleted);
  // Dating shows first names only
  const shownName = gone ? "Deleted account" : friends ? data.other.name : data.other.name.split(" ")[0];
  const accent = friends ? "bg-mint text-bg" : "bg-rose text-white";
  const back = () => router.push(friends ? "/meet/chats" : "/dating/matches");
  const gate = data.gate ?? "open";
  const first = gone ? "They" : data.other.name.split(" ")[0];
  const hasText = text.trim().length > 0;
  const closed = Boolean(data.closed) || gone;
  const last = data.messages[count - 1];
  // saying yes to a date is a reply too
  const theirTurn = !friends && !closed && count > 0 && last.fromId !== data.meId && last.date?.status !== "accepted";
  // something to say first: a film you share, then (in Dating) a filmy line or two
  const lines = closed || count > 0 ? [] : [...(data.film ? [filmOpener(data.film)] : []), ...(friends ? [] : filmyLines(id))].slice(0, 3);
  const opener = !friends && !closed && count === 0 ? data.opener : "";

  const hasDate = data.messages.some((m) => m.date);
  // what a new match starts from: the evening, then three questions. They stay above the messages until they've done their job
  const startWith = !friends && !closed && (data.three || data.evening) && (
    <div className="mx-auto mt-5 grid w-full max-w-[340px] gap-3 text-left">
      {data.evening && !hasDate && (
        <div className="overflow-hidden rounded-[24px]">
          <EveningTicket evening={data.evening} label={data.evening.both ? "You both said yes to this" : undefined} className="px-5 pb-4 pt-2" />
          {data.evening.at && (
            <div className="bg-[#fdeee2] px-5 pb-5">
              <button onClick={() => { haptic("tap", "open"); setPlanner(fromEvening(data.evening!)); }} className="press h-11 w-full rounded-full bg-rose text-[14.5px] font-semibold text-white">Ask {shownName}</button>
            </div>
          )}
        </div>
      )}
      {data.three && <FirstThree convoId={id} name={shownName} three={data.three} onChange={(three) => setData((cur) => (cur ? { ...cur, three } : cur))} />}
    </div>
  );

  return (
    <div className={`${friends ? "theme-day " : ""}flex h-dvh flex-col bg-bg text-ink`}>
      <AnimatePresence>
        {call && (
          <CallScreen
            key="call"
            convoId={id}
            name={data.other.name}
            photo={data.other.photo}
            start={call}
            signals={callSignals}
            onClose={() => setCall(null)}
          />
        )}
      </AnimatePresence>
      <header className="flex items-center gap-2 border-b border-line bg-surface/80 px-3 py-2.5 backdrop-blur-xl pt-[max(0.625rem,env(safe-area-inset-top))]">
        <button onClick={back} className="press -ml-1 grid size-11 place-items-center rounded-full text-ink-soft" aria-label="Back">
          <ArrowLeft size={20} />
        </button>
        <img src={data.other.photo} alt="" className="pop-in size-9 rounded-full object-cover" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-base font-semibold leading-tight text-ink">{shownName}</h1>
          {data.other.neighborhood && <p className="truncate text-[12px] text-ink-faint">{data.other.neighborhood}</p>}
        </div>
        {data.call && !closed && gate === "open" && ((cs: CallState) => (
          <>
            {(["voice", "video"] as const).map((k) => (
              <button
                key={k}
                onClick={() => {
                  if (!cs.unlocked) {
                    haptic("tick");
                    return flash(callHint(cs, data.other.name.split(" ")[0]));
                  }
                  haptic("tap");
                  setCall({ dir: "out", video: k === "video" });
                }}
                aria-label={k === "video" ? "Video call" : "Voice call"}
                aria-disabled={!cs.unlocked || undefined}
                className={`press grid size-10 place-items-center rounded-full ${cs.unlocked ? "text-ink" : "text-ink-faint opacity-50"}`}
              >
                {k === "video" ? <Video size={20} /> : <Phone size={19} />}
              </button>
            ))}
          </>
        ))(data.call)}
        <button onClick={() => setMenu(true)} className="press -mr-1 grid size-11 place-items-center rounded-full text-ink-soft" aria-label="More">
          <MoreVertical size={20} />
        </button>
      </header>

      <main
        className="flex-1 overflow-y-auto px-4 py-4"
        onScroll={(e) => {
          const el = e.currentTarget;
          pinnedRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        {data.messages.length === 0 ? (
          <div className="grid h-full place-items-center text-center">
            <div className="rise">
              <img src={data.other.photo} alt="" className="mx-auto size-20 rounded-full border-2 border-surface object-cover" style={{ boxShadow: "var(--shadow-card)" }} />
              <p className="mt-3 font-display text-lg font-semibold text-ink">Say hello to {shownName}</p>
              <p className="mt-1 text-sm text-ink-soft">{friends ? (gate === "new" ? "Say what made you want to write. It helps." : "You share interests nearby.") : "You liked each other."}</p>
              {startWith}
              {opener && (
                <button
                  onClick={() => {
                    haptic("tap");
                    setText(`"${opener}" `);
                    inputRef.current?.focus();
                  }}
                  className="press mx-auto mt-5 block max-w-[300px] rounded-3xl border border-rose/30 bg-rose-soft px-4 py-3.5 text-left"
                >
                  <span className="flex items-center gap-1.5 text-[12px] font-semibold text-rose">
                    <Quote size={13} /> {data.other.name.split(" ")[0]} wants to know
                  </span>
                  <span className="mt-1 block font-display text-[18px] leading-snug text-ink">{opener}</span>
                  <span className="mt-2 block text-[12px] text-ink-soft">Tap to answer it as your first message</span>
                </button>
              )}
              {lines.length > 0 && (
                <div className="mx-auto mt-5 grid max-w-[320px] gap-2" role="group" aria-label="Something to say first">
                  {lines.map((l) => (
                    <button
                      key={l}
                      onClick={() => {
                        haptic("tap");
                        setText(l);
                        inputRef.current?.focus();
                      }}
                      className="press rounded-2xl border border-line-strong bg-surface px-4 py-2.5 text-left text-[14px] leading-snug text-ink"
                    >
                      {l}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
          {count < 12 && startWith && <div className="mb-5 -mt-3">{startWith}</div>}
          {data.messages.map((m, i) => {
            const isMine = m.fromId === data.meId;
            const prev = data.messages[i - 1];
            const next = data.messages[i + 1];
            const startsRun = !prev || prev.fromId !== m.fromId;
            const endsRun = !next || next.fromId !== m.fromId;
            const isNew = i >= loadedCount;
            if (m.date) {
              return (
                <motion.div
                  key={m.id}
                  initial={isNew ? (reduce ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.94 }) : false}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", duration: 0.45, bounce: 0.25 }}
                  className={`flex ${isMine ? "justify-end" : "justify-start"} ${i > 0 ? "mt-3" : ""}`}
                >
                  <DateCard
                    date={m.date}
                    mine={isMine}
                    name={data.other.name.split(" ")[0]}
                    onAnswer={(a) => answer(m, a)}
                    onSuggest={() => setPlanner({ place: m.date!.place })}
                  />
                </motion.div>
              );
            }
            return (
              <motion.div
                key={m.id}
                // sent bubbles rise from the composer (bottom right), received ones slide in from the left
                initial={isNew ? (reduce ? { opacity: 0 } : { opacity: 0, x: isMine ? 12 : -12, y: isMine ? 14 : 4, scale: 0.96 }) : false}
                animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                transition={{ duration: 0.26, ease: EASE_OUT }}
                style={{ transformOrigin: isMine ? "bottom right" : "bottom left" }}
                className={`flex ${m.failed ? "flex-col items-end" : isMine ? "justify-end" : "justify-start"} ${startsRun && i > 0 ? "mt-3" : "mt-1"}`}
              >
                <span
                  className={`max-w-[78%] break-words [overflow-wrap:anywhere] rounded-2xl ${m.failed ? "opacity-60" : ""} px-3.5 py-2 text-[15px] leading-snug ${
                    isMine
                      ? `${accent} ${endsRun ? "rounded-br-md" : ""}`
                      : `border border-line bg-surface text-ink ${endsRun ? "rounded-bl-md" : ""}`
                  }`}
                  style={isMine && endsRun && !m.failed ? { boxShadow: friends ? "var(--shadow-mint)" : "var(--shadow-rose)" } : undefined}
                >
                  {m.call?.missed ? (isMine ? "No answer" : m.call.video ? "Missed video call" : "Missed call") : m.text}
                </span>
                {m.failed && (
                  <button
                    onClick={() => retry(m)}
                    className="press mt-1 inline-flex min-h-8 items-center gap-1 px-1 text-[12px] font-semibold text-rose"
                    aria-label={`Not sent. Tap to retry: ${m.text}`}
                  >
                    <RotateCw size={12} /> Not sent · Tap to retry
                  </button>
                )}
              </motion.div>
            );
          })}
          </>
        )}
        <div ref={endRef} />
      </main>

      {closed ? (
        <div className="border-t border-line bg-surface px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center">
          <p className="text-sm text-ink-soft">{gone ? "This account was deleted. You can read this chat but not reply." : "This chat is closed. You are no longer matched."}</p>
          <button onClick={back} className="press mt-2 text-sm font-semibold text-rose">{friends ? "Back to chats" : "Back to matches"}</button>
        </div>
      ) : gate === "asked" ? (
        <section aria-label="Message request" className="rise border-t border-line bg-surface px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p className="text-[15px] font-semibold text-ink">{first} wants to message you</p>
          <p className="mt-0.5 text-[13px] text-ink-soft">They can&apos;t write again or call unless you accept. If you decline, we won&apos;t tell them.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => answerRequest("decline")} className="press h-12 rounded-full bg-surface-2 text-[15px] font-semibold text-ink">Decline</button>
            <button onClick={() => answerRequest("accept")} className="press h-12 rounded-full bg-mint text-[15px] font-semibold text-white">Accept</button>
          </div>
          <div className="mt-1 flex justify-center gap-5">
            <Link href={`/meet/people/${data.other.id}`} className="press flex h-10 items-center text-[13px] font-semibold text-ink-soft">See profile</Link>
            <button onClick={() => ask("block")} className="press h-10 text-[13px] font-semibold text-rose">Block</button>
          </div>
        </section>
      ) : gate === "sent" ? (
        <div role="status" className="border-t border-line bg-surface px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center">
          <p className="text-[15px] font-semibold text-ink">Message sent</p>
          <p className="mt-0.5 text-[13px] text-ink-soft">You can write more once {first} accepts.</p>
        </div>
      ) : (
      <div className="border-t border-line bg-surface px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        {gate === "new" && <p className="mb-2 px-1 text-[12.5px] text-ink-soft">You can send one message. If {first} accepts, you can chat.</p>}
        {theirTurn && (
          <div className="mb-2 flex items-center justify-between gap-2 px-1">
            <p className="text-[12px] text-ink-faint">Your turn to reply</p>
            <button onClick={() => ask("close")} className="press inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong px-3.5 text-[12px] font-semibold text-ink-soft">
              <HandHeart size={14} /> Not feeling it
            </button>
          </div>
        )}
        <div className="flex items-center gap-2">
          {!friends && (
            <button
              onClick={() => {
                haptic("tap", "open");
                setPlanner({});
              }}
              aria-label="Plan a date"
              className="press grid size-11 shrink-0 place-items-center rounded-full bg-rose-soft text-rose"
            >
              <CalendarHeart size={20} />
            </button>
          )}
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            maxLength={gate === "new" ? REQUEST_MAX : 2000}
            placeholder={`Message ${shownName}`}
            aria-label={`Message ${shownName}`}
            className="h-11 min-w-0 flex-1 rounded-full border border-line-strong bg-bg-2 px-4 text-[16px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-ink-faint"
          />
          {/* morphs only when the field flips between empty and filled, not on every keystroke */}
          <motion.button
            onClick={send}
            disabled={sending || !hasText}
            animate={{ scale: hasText ? 1 : 0.9 }}
            whileTap={hasText ? { scale: 0.9 } : undefined}
            transition={{ type: "spring", duration: 0.3, bounce: 0.25 }}
            className={`grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-200 ${
              hasText ? accent : "bg-surface-2 text-ink-faint"
            }`}
            style={hasText ? { boxShadow: friends ? "var(--shadow-mint)" : "var(--shadow-rose)" } : undefined}
            aria-label="Send"
          >
            {/* on send the arrow flies up out of the button and a fresh one rises in */}
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={sentN}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, rotate: hasText ? 0 : 90, y: hasText ? 0 : 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -26, scale: 0.8, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
                transition={{ duration: 0.26, ease: EASE_OUT }}
                className="grid place-items-center"
              >
                <ArrowUp size={19} strokeWidth={2.5} />
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
      )}

      <AnimatePresence>
        {planner && (
          <DatePlanner
            convoId={id}
            name={data.other.name.split(" ")[0]}
            initial={planner.place}
            initialAt={planner.at}
            onClose={() => setPlanner(null)}
            onSent={(msg) => {
              savedIds.current.add(msg.id);
              setPlanner(null);
              setData((cur) =>
                cur
                  ? { ...cur, messages: [...cur.messages.map((m) => (m.date?.status === "pending" ? { ...m, date: { ...m.date, status: "replaced" as const } } : m)), msg] }
                  : cur
              );
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {menu && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMenu(false)}
            className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end bg-bg/60 backdrop-blur-sm"
          >
            <motion.div
              ref={menuBox}
              role="dialog"
              aria-modal="true"
              aria-label="Chat options"
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", duration: 0.35, bounce: 0.1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl border-t border-line bg-surface p-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
              style={{ boxShadow: "var(--shadow-pop)" }}
            >
              <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-line-strong" />
              {!friends && !closed && (
                <button onClick={() => ask("close")} className="press flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left text-[15px] font-semibold text-ink">
                  <HandHeart size={18} className="text-ink-soft" /> Not feeling it
                  <span className="ml-auto text-[12px] font-normal text-ink-faint">Sends a kind goodbye</span>
                </button>
              )}
              {gone ? (
                <p className="px-4 py-3 text-[13px] text-ink-soft">This account was deleted, so there is no one to report or block.</p>
              ) : (
                <>
                  <button onClick={report} disabled={reporting} className="press flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left text-[15px] font-semibold text-ink disabled:opacity-60">
                    <Flag size={18} className="text-ink-soft" /> Report {shownName}
                  </button>
                  <button onClick={() => ask("block")} className="press flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left text-[15px] font-semibold text-rose">
                    <Ban size={18} /> Block {shownName}
                  </button>
                </>
              )}
              <button onClick={() => setMenu(false)} className="press mt-1 w-full rounded-2xl bg-bg-2 px-4 py-3.5 text-[15px] font-semibold text-ink-soft">Cancel</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setConfirm(null)}
            className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end bg-bg/60 backdrop-blur-sm"
          >
            <motion.div
              ref={confirmBox}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="confirm-title"
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", duration: 0.35, bounce: 0.1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl border-t border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
              style={{ boxShadow: "var(--shadow-pop)" }}
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong" />
              {confirm === "close" ? (
                <>
                  <p id="confirm-title" className="font-display text-[22px] font-semibold leading-tight text-ink">Unmatch with {data.other.name.split(" ")[0]}?</p>
                  <p className="mt-1.5 text-sm text-ink-soft">You won&apos;t see each other again. We&apos;ll send a kind goodbye for you.</p>
                  <button onClick={notFeelingIt} className="press mt-5 h-12 w-full rounded-full bg-ink text-[15px] font-semibold text-bg">Unmatch</button>
                  <button onClick={() => setConfirm(null)} className="press mt-2 h-12 w-full rounded-full bg-bg-2 text-[15px] font-semibold text-ink-soft">Keep chatting</button>
                </>
              ) : (
                <>
                  <p id="confirm-title" className="font-display text-[22px] font-semibold leading-tight text-ink">Block {shownName}?</p>
                  <p className="mt-1.5 text-sm text-ink-soft">This chat closes and {friends ? "they" : "you unmatch. They"} won&apos;t see you or message you again.</p>
                  <button onClick={block} className="press mt-5 h-12 w-full rounded-full bg-rose text-[15px] font-semibold text-white">Block</button>
                  <button onClick={() => setConfirm(null)} className="press mt-2 h-12 w-full rounded-full bg-bg-2 text-[15px] font-semibold text-ink-soft">Cancel</button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
            className="fixed inset-x-0 bottom-24 z-50 mx-auto flex max-w-[440px] justify-center px-4"
          >
            <div className="flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-bg" style={{ boxShadow: "var(--shadow-pop)" }}>
              <Check size={15} /> {toast}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Which world the last chat (or Dating tab) was in, so the loading state matches the thread it turns into.
const WORLD_KEY = "spot:chat-world";
/** The date planner, filled in from an evening. Without a place on Spot, only the time is set and you choose where. */
const fromEvening = (e: Evening) => ({ at: e.at ?? undefined, ...(e.venue ? { place: { name: e.venue.name, area: e.area, businessId: e.venue.businessId } } : {}) });

function rememberWorld(kind: string) {
  try {
    sessionStorage.setItem(WORLD_KEY, kind === "friends" ? "friends" : "dating");
  } catch {}
}
const noSubscribe = () => () => {};
const readWorld = () => {
  try {
    return sessionStorage.getItem(WORLD_KEY);
  } catch {
    return null;
  }
};

// header + alternating bubbles + composer, so the layout does not jump when data lands
function ThreadSkeleton() {
  // unknown (first load, server render): the neutral night theme, never a flash of mint
  const day = useSyncExternalStore(noSubscribe, readWorld, () => null) === "friends";
  const rows = [
    { mine: false, w: "w-44" },
    { mine: false, w: "w-28" },
    { mine: true, w: "w-52" },
    { mine: false, w: "w-36" },
    { mine: true, w: "w-24" },
    { mine: true, w: "w-40" },
  ];
  return (
    <div className={`${day ? "theme-day " : ""}flex h-dvh flex-col bg-bg`} role="status" aria-label="Loading chat">
      <div className="flex items-center gap-3 border-b border-line bg-surface/80 px-3 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))]">
        <div className="size-11" />
        <Skeleton className="size-9 rounded-full!" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-2.5 w-16" />
        </div>
      </div>
      <div className="flex-1 space-y-2 px-4 py-4">
        {rows.map((r, i) => (
          <div key={i} className={`flex ${r.mine ? "justify-end" : "justify-start"}`}>
            <Skeleton className={`h-9 ${r.w} rounded-2xl!`} />
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 border-t border-line bg-surface px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <Skeleton className="h-11 flex-1 rounded-full!" />
        <Skeleton className="size-11 rounded-full!" />
      </div>
    </div>
  );
}
