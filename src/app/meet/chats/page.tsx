"use client";

import { smallCover } from "@/lib/covers";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MessageCircle, Bell, Heart, MessageSquare, CalendarCheck, UserPlus, Hand, Sparkles, Users } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import { groupByDay } from "@/lib/when";
import type { Gate } from "@/lib/gate";
import { haptic } from "@/lib/haptics";
import { RetryCard } from "@/components/RetryCard";

type Convo = {
  id: string;
  kind: string;
  other: { name: string; neighborhood: string; photo: string };
  lastText: string;
  lastMessageAt: string | null;
  lastFromThem?: boolean;
  gate?: Gate;
};

type Note = {
  id: string;
  kind: string;
  text: string;
  href: string | null;
  read: boolean;
  createdAt: string;
  actor?: { name: string; photo: string };
};

type Tab = "chats" | "activity";
const EASE = [0.16, 1, 0.3, 1] as const;

// What happened, as a small badge on the actor's face.
const KIND: Record<string, { Icon: typeof Heart; cls: string }> = {
  adda: { Icon: Users, cls: "bg-marigold text-[#2b1a02]" },
  like: { Icon: Heart, cls: "bg-rose text-white" },
  match: { Icon: Heart, cls: "bg-rose text-white" },
  comment: { Icon: MessageSquare, cls: "bg-ink text-bg" },
  rsvp: { Icon: CalendarCheck, cls: "bg-mint text-white" },
  join: { Icon: UserPlus, cls: "bg-mint text-white" },
  request: { Icon: MessageCircle, cls: "bg-mint text-white" },
  follow: { Icon: UserPlus, cls: "bg-ink text-bg" },
  wave: { Icon: Hand, cls: "bg-ember text-white" },
  "plan-chat": { Icon: MessageSquare, cls: "bg-mint text-white" },
  friend: { Icon: UserPlus, cls: "bg-mint text-white" },
  reminder: { Icon: CalendarCheck, cls: "bg-ember text-white" },
};

/** "now", "12 min", "3 h", then the clock (same day, or always when a day heading already says the date) or the date. */
function ago(iso: string | null, clockOnly = false) {
  if (!iso) return "";
  const d = new Date(iso);
  const mins = Math.round((Date.now() - +d) / 6e4);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins} min`;
  if (mins < 6 * 60) return `${Math.round(mins / 60)} h`;
  const sameDay = clockOnly || new Date().toDateString() === d.toDateString();
  return new Intl.DateTimeFormat("en-IN", sameDay ? { hour: "numeric", minute: "2-digit", hour12: true } : { day: "numeric", month: "short" })
    .format(d);
}

export default function InboxPage() {
  return (
    <Suspense fallback={null}>
      <Inbox />
    </Suspense>
  );
}

function Inbox() {
  const router = useRouter();
  const params = useSearchParams();
  const tab: Tab = params.get("tab") === "activity" ? "activity" : "chats";
  const reduce = useReducedMotion();

  const [convos, setConvos] = useState<Convo[] | null>(null);
  const [planChats, setPlanChats] = useState<PlanChat[]>([]);
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [convosFailed, setConvosFailed] = useState(false);
  const [notesFailed, setNotesFailed] = useState(false);

  const loadConvos = useCallback(() => {
    fetch("/api/chat?kind=friends")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        setConvos(d.convos ?? []);
        setConvosFailed(false);
      })
      .catch(() => {
        setConvosFailed(true);
        setConvos((c) => c ?? []);
      });
  }, []);
  const loadNotes = useCallback(() => {
    fetch("/api/me/notifications")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        setNotes(d.items ?? []);
        setUnread(d.unread ?? 0);
        setNotesFailed(false);
      })
      .catch(() => {
        setNotesFailed(true);
        setNotes((n) => n ?? []);
      });
  }, []);

  useEffect(() => {
    loadConvos();
    loadNotes();
    fetch("/api/meet/plan-chats")
      .then((r) => (r.ok ? r.json() : { chats: [] }))
      .then((d) => setPlanChats(d.chats ?? []))
      .catch(() => {});
  }, [loadConvos, loadNotes]);

  // Opening Activity reads everything. Rows keep their tint for this visit so you can see what was new;
  // the header bell picks up the cleared count on the next navigation.
  useEffect(() => {
    if (tab !== "activity" || !unread) return;
    fetch("/api/me/notifications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ all: true }) })
      .then((r) => r.ok && setUnread(0))
      .catch(() => {});
  }, [tab, unread]);

  const asks = convos?.filter((c) => c.gate === "asked") ?? [];
  const chats = convos?.filter((c) => c.gate !== "asked") ?? null;
  const waiting = chats?.filter((c) => c.lastFromThem).length ?? 0;
  const context =
    tab === "chats"
      ? convos === null
        ? " "
        : waiting
          ? `${waiting} waiting on your reply`
          : chats?.length
            ? `${chats.length} ${chats.length === 1 ? "conversation" : "conversations"}, all caught up`
            : planChats.length
              ? `${planChats.length} plan ${planChats.length === 1 ? "chat" : "chats"}`
              : "Nobody yet"
      : notes === null
        ? " "
        : unread
          ? `${unread} new since you last looked`
          : "What's happening on your plans and posts";

  return (
    <div className="pt-3">
      <div className="px-4">
        <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight text-ink">Inbox</h1>
        <p className="mt-2 h-5 text-[14px] text-ink-soft">{context}</p>

        <div role="tablist" aria-label="Inbox" className="mt-4 grid grid-cols-2 rounded-full bg-surface-2 p-1">
          {(["chats", "activity"] as Tab[]).map((t) => {
            const on = tab === t;
            return (
              <button
                key={t}
                role="tab"
                aria-selected={on}
                onClick={() => {
                  haptic("tick");
                  router.replace(t === "activity" ? "/meet/chats?tab=activity" : "/meet/chats", { scroll: false });
                }}
                className={`press relative flex h-10 items-center justify-center gap-2 rounded-full text-[14px] font-semibold transition-colors duration-200 ${
                  on ? "text-ink" : "text-ink-soft"
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="inbox-seg"
                    className="absolute inset-0 rounded-full bg-surface"
                    style={{ boxShadow: "var(--shadow-card)" }}
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <span className="relative">{t === "chats" ? "Chats" : "Activity"}</span>
                {t === "activity" && unread > 0 && (
                  <span className="tnum pop-in relative grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose px-1 text-[10px] font-semibold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
                {t === "chats" && waiting > 0 && <span className="relative size-1.5 rounded-full bg-mint" aria-label={`${waiting} unread`} />}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
          transition={{ duration: 0.22, ease: EASE }}
          className="mt-4"
        >
          {tab === "chats" ? (
            <>
              <PlanChats chats={planChats} />
              <Requests asks={asks} />
              {convosFailed && !convos?.length ? <RetryCard title="Couldn't load your chats" className="mx-4" onRetry={() => { setConvosFailed(false); setConvos(null); loadConvos(); }} /> : (!asks.length || !!chats?.length) && <Chats convos={chats} hasPlanChats={planChats.length > 0} />}
            </>
          ) : (
            notesFailed && !notes?.length ? <RetryCard title="Couldn't load your activity" className="mx-4" onRetry={() => { setNotesFailed(false); setNotes(null); loadNotes(); }} /> : <Activity notes={notes} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function RowsSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="px-4">
      {["w-3/5", "w-5/6", "w-1/2", "w-2/3", "w-3/4"].map((w, i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <Skeleton className="size-12 shrink-0 rounded-full!" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className={`h-3 ${w}`} />
          </div>
          <Skeleton className="h-2.5 w-8" />
        </div>
      ))}
    </div>
  );
}

function Empty({ Icon, line, action, href }: { Icon: typeof Bell; line: string; action: string; href: string }) {
  return (
    <div className="rise mx-4 mt-6 flex flex-col items-center rounded-[28px] bg-surface-2 px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-surface text-mint-deep" style={{ boxShadow: "var(--shadow-card)" }}>
        <Icon size={24} />
      </span>
      <p className="mt-4 max-w-[28ch] text-[15px] text-ink-soft">{line}</p>
      <Link href={href} className="press mt-5 rounded-full bg-ink px-5 py-2.5 text-[14px] font-semibold text-bg">
        {action}
      </Link>
    </div>
  );
}

type PlanChat = { id: string; title: string; startAt: string; cover: string; lastText: string; lastMine: boolean; lastAt: string | null };

/** Group chats for the plans you're going to, as a row of covers above your one-to-one chats. */
function PlanChats({ chats }: { chats: PlanChat[] }) {
  if (!chats.length) return null;
  const sub = (c: PlanChat) => (c.lastText ? `${c.lastMine ? "You: " : ""}${c.lastText}` : "No messages yet");
  // one or two plan chats read like any other chat; a row of covers only earns its space with more
  if (chats.length <= 2)
    return (
      <section aria-label="Plan chats" className="mb-2">
        <h2 className="px-4 pb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Plan chats</h2>
        <ul>
          {chats.map((c) => (
            <li key={c.id}>
              <Link href={`/plan-chat/${c.id}`} className="press flex items-center gap-3 px-4 transition-colors active:bg-surface-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" decoding="async" src={smallCover(c.cover)} alt="" className="size-[52px] shrink-0 rounded-2xl object-cover" />
                <span className="min-w-0 flex-1 border-b border-line py-3">
                  <span className="block truncate text-[16px] font-medium text-ink">{c.title}</span>
                  <span className="mt-0.5 block truncate text-[14px] text-ink-soft">{sub(c)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <section aria-label="Plan chats" className="mb-4">
      <h2 className="px-4 pb-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Plan chats</h2>
      <ul className="no-bar flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1">
        {chats.map((c) => (
          <li key={c.id} className="w-[180px] shrink-0 snap-start">
            <Link href={`/plan-chat/${c.id}`} className="press block overflow-hidden rounded-3xl bg-surface" style={{ boxShadow: "var(--shadow-card)" }}>
              <span className="relative block h-16">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" decoding="async" src={c.cover} alt="" className="absolute inset-0 size-full object-cover" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                <span className="absolute bottom-1.5 left-2.5 right-2.5 truncate text-[13px] font-semibold text-white">{c.title}</span>
              </span>
              <span className="block truncate px-3 py-2 text-[12.5px] text-ink-soft">
                {sub(c)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** People you don't know yet who'd like to talk. They stay here, apart from your chats, until you answer. */
function Requests({ asks }: { asks: Convo[] }) {
  if (!asks.length) return null;
  return (
    <section aria-label="Message requests" className="mx-4 mb-4 rounded-[28px] bg-mint-soft p-3">
      <h2 className="px-1.5 pb-2 pt-0.5 font-display text-[18px] font-semibold text-mint-deep">
        {asks.length} {asks.length === 1 ? "person wants" : "people want"} to message you
      </h2>
      <ul className="space-y-2">
        {asks.map((c) => (
          <li key={c.id}>
            <Link href={`/chat/${c.id}`} className="press flex items-center gap-3 rounded-3xl bg-surface p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" decoding="async" src={c.other.photo} alt="" className="size-11 shrink-0 rounded-full object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold text-ink">{c.other.name}</span>
                <span className="block truncate text-[13.5px] text-ink-soft">{c.lastText}</span>
              </span>
              <span className="tnum shrink-0 text-[12px] text-ink-soft">{ago(c.lastMessageAt)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Chats({ convos, hasPlanChats }: { convos: Convo[] | null; hasPlanChats: boolean }) {
  if (!convos) return <RowsSkeleton />;
  if (!convos.length && hasPlanChats)
    return (
      <p className="px-5 pt-3 text-[13px] text-ink-soft">
        Chats with one person show up here. <Link href="/meet/nearby?tab=people" className="inline-flex min-h-8 items-center font-semibold text-mint-deep">Find people nearby</Link>
      </p>
    );
  if (!convos.length) return <Empty Icon={MessageCircle} line="Wave at someone nearby and your conversation lands here" action="Find people" href="/meet/people" />;
  return (
    <ul className="stagger">
      {convos.map((c) => {
        const hot = Boolean(c.lastFromThem);
        return (
          <li key={c.id}>
            <Link href={`/chat/${c.id}`} className="press flex items-center gap-3 px-4 transition-colors active:bg-surface-2">
              <span className="relative shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" decoding="async" src={c.other.photo} alt="" className={`size-[52px] rounded-full object-cover ${hot ? "ring-2 ring-mint ring-offset-2 ring-offset-bg" : ""}`} />
              </span>
              <span className="min-w-0 flex-1 border-b border-line py-3">
                <span className="flex items-baseline justify-between gap-3">
                  <span className={`truncate text-[16px] text-ink ${hot ? "font-semibold" : "font-medium"}`}>{c.other.name}</span>
                  <span className={`tnum shrink-0 text-[12px] ${hot ? "font-semibold text-mint-deep" : "text-ink-faint"}`}>{ago(c.lastMessageAt)}</span>
                </span>
                <span className="mt-0.5 flex items-center gap-2">
                  <span className={`min-w-0 flex-1 truncate text-[14px] ${hot ? "text-ink" : c.lastText ? "text-ink-soft" : "text-mint-deep"}`}>
                    {c.gate === "sent" ? "Message sent, waiting for a yes" : c.lastText ? (hot ? c.lastText : `You: ${c.lastText}`) : `Say hello to ${c.other.name.split(" ")[0]}`}
                  </span>
                  {hot && <span className="size-2.5 shrink-0 rounded-full bg-mint" aria-label="Unread" />}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Activity({ notes }: { notes: Note[] | null }) {
  if (!notes) return <RowsSkeleton />;
  if (!notes.length) return <Empty Icon={Bell} line="When people join your plans or reply to your posts, you will see it here" action="Start a plan" href="/meet/create" />;
  return (
    <div className="space-y-5">
      {groupByDay(notes, (n) => n.createdAt).map((g) => (
        <section key={g.day}>
          <h2 className="px-4 pb-1 font-display text-[17px] font-semibold text-ink">{g.day}</h2>
          <ul className="stagger space-y-1">
            {g.items.map((n) => (
              <li key={n.id}>
                <NoteRow n={n} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function NoteRow({ n }: { n: Note }) {
  const k = KIND[n.kind] ?? { Icon: Sparkles, cls: "bg-ink-soft text-white" };
  const name = n.actor && n.text.startsWith(n.actor.name) ? n.actor.name : "";
  const rest = name ? n.text.slice(name.length) : n.text;
  const body = (
    <>
      <span className="relative shrink-0">
        {n.actor ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img loading="lazy" decoding="async" src={n.actor.photo} alt="" className="size-12 rounded-full object-cover" />
        ) : (
          <span className="grid size-12 place-items-center rounded-full bg-surface-2 text-ink-soft">
            <Bell size={18} />
          </span>
        )}
        <span className={`absolute -bottom-0.5 -right-0.5 grid size-[22px] place-items-center rounded-full ring-[2.5px] ring-bg ${k.cls}`}>
          <k.Icon size={11} strokeWidth={2.5} fill={n.kind === "like" || n.kind === "match" ? "currentColor" : "none"} />
        </span>
      </span>
      <span className="line-clamp-2 min-w-0 flex-1 text-[14.5px] leading-snug text-ink-soft">
        {name && <span className="font-semibold text-ink">{name}</span>}
        {rest}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1.5 self-start pt-1">
        <span className={`tnum text-[12px] ${n.read ? "text-ink-faint" : "font-semibold text-mint-deep"}`}>{ago(n.createdAt, true)}</span>
        {!n.read && <span className="size-2 rounded-full bg-mint" aria-label="New" />}
      </span>
    </>
  );
  const cls = `press mx-2 flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors ${n.read ? "active:bg-surface-2" : "bg-mint-soft/60"}`;
  return n.href ? (
    <Link href={n.href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
