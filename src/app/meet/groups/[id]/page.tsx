"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, MapPin, UsersRound, Check, Repeat, CalendarDays, Clock } from "lucide-react";
import { Skeleton, CardSkeleton } from "@/components/Skeleton";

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

type Session = { id: string; title: string; when: string; venue: string; going: number; spotsLeft: number };
type Detail = {
  id: string;
  name: string;
  category: string;
  neighborhood: string;
  description: string;
  womenOnly: boolean;
  memberCount: number;
  cadence: string;
  sessions: Session[];
  joined: boolean;
  members: { id: string; name: string; role: string; photo: string }[];
};

export default function GroupDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [g, setG] = useState<Detail | null>(null);
  const [busy, setBusy] = useState(false);
  // Set only when you join here, so your tile slides into the member grid; on reload the API lists you itself.
  const [justJoined, setJustJoined] = useState(false);
  const [myPhoto, setMyPhoto] = useState("");
  const reduce = useReducedMotion();

  useEffect(() => {
    fetch(`/api/meet/groups/${id}`).then((r) => r.json()).then((d) => setG(d.error ? null : d)).catch(() => setG(null));
    fetch("/api/me/profile").then((r) => r.json()).then((d) => d?.photo && setMyPhoto(d.photo)).catch(() => {});
  }, [id]);

  async function toggle() {
    if (!g) return;
    setBusy(true);
    const next = !g.joined;
    setG({ ...g, joined: next, memberCount: g.memberCount + (next ? 1 : -1) });
    setJustJoined(next);
    try {
      await fetch(`/api/meet/groups/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: next ? "join" : "leave" }),
      });
    } finally {
      setBusy(false);
    }
  }

  if (!g) {
    return (
      <div role="status" aria-label="Loading" className="px-4 pt-3">
        <Skeleton className="mb-3 size-9 rounded-full" />
        <div className="flex items-start gap-3">
          <Skeleton className="size-14 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-2 pt-1">
            <Skeleton className="h-3.5 w-16 rounded-full" />
            <Skeleton className="h-6 w-4/5" />
            <Skeleton className="h-3.5 w-1/2" />
          </div>
        </div>
        <Skeleton className="mt-5 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-3/4" />
        <Skeleton className="mt-5 h-[52px] w-full rounded-2xl" />
        <Skeleton className="mt-7 h-3 w-20" />
        <Skeleton className="mt-3 h-10 w-full rounded-2xl" />
        <div className="mt-2.5">
          <CardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-3">
      <button onClick={() => router.back()} className="press mb-3 grid size-9 place-items-center rounded-full bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-card)" }}>
        <ArrowLeft size={18} />
      </button>

      <div className="flex items-start gap-3">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
          <UsersRound size={26} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-soft">{g.category}</span>
            {g.womenOnly && <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[10px] font-semibold text-rose">Women only</span>}
          </div>
          <h1 className="mt-1.5 font-display text-[1.5rem] font-semibold leading-tight tracking-tight text-ink">{g.name}</h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-soft">
            <MapPin size={13} className="text-mint-deep" /> {g.neighborhood}
            <span className="text-ink-faint">
              · <Tick n={g.memberCount} /> members
            </span>
          </p>
        </div>
      </div>

      <p className="mt-4 text-[15px] leading-relaxed text-ink">{g.description}</p>

      <button
        onClick={toggle}
        disabled={busy}
        aria-pressed={g.joined}
        className={`press mt-4 grid h-[52px] w-full place-items-center overflow-hidden rounded-2xl border text-center font-semibold transition-[background-color,border-color,color,box-shadow] duration-200 ${
          g.joined ? "border-mint bg-mint-soft text-mint-deep" : "border-transparent bg-mint text-white"
        }`}
        style={{ boxShadow: g.joined ? "none" : "var(--shadow-mint)" }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={g.joined ? "member" : "join"}
            initial={{ opacity: 0, y: reduce ? 0 : 10, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: reduce ? 0 : -10, filter: "blur(2px)" }}
            transition={{ duration: 0.22, ease: EASE }}
            className="flex items-center justify-center gap-1.5"
          >
            {g.joined ? (
              <>
                <Check size={17} strokeWidth={3} className={reduce ? "" : "pop-in"} /> You&apos;re a member
              </>
            ) : (
              "Join group"
            )}
          </motion.span>
        </AnimatePresence>
      </button>

      {(g.cadence || g.sessions.length > 0) && (
        <section className="mt-6">
          <h2 className="mb-2 text-[13px] font-semibold text-ink-faint">Schedule</h2>
          <div className="stagger">
          {g.cadence && (
            <div className="mb-2.5 flex items-center gap-2 rounded-2xl bg-mint-soft px-3.5 py-2.5">
              <Repeat size={15} className="shrink-0 text-mint-deep" />
              <p className="text-[13px] font-semibold text-mint-deep">Meets {g.cadence}</p>
            </div>
          )}
          {g.sessions.length > 0 ? (
            <div className="stagger space-y-2">
              {g.sessions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => router.push(`/meet/plans/${s.id}`)}
                  className="press lift flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-mint-deep">
                    <CalendarDays size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[15px] font-semibold text-ink">{s.title}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-ink-soft">
                      <Clock size={11} className="text-mint-deep" /> {s.when}
                      {s.venue ? <span className="truncate text-ink-faint">{` · ${s.venue}`}</span> : null}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="tnum font-display text-lg font-semibold leading-none text-mint-deep">{s.spotsLeft}</p>
                    <p className="text-[10px] font-semibold text-ink-faint">left</p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="flex items-center gap-2.5 rounded-2xl border border-dashed border-line-strong px-3.5 py-3 text-[13px] text-ink-soft">
              <CalendarDays size={16} className="shrink-0 text-ink-faint" />
              No sessions in the next 4 weeks. Check back soon.
            </p>
          )}
          </div>
        </section>
      )}

      <h2 className="mb-3 mt-7 text-[13px] font-semibold text-ink-faint">Members</h2>
      <div className="grid grid-cols-4 gap-x-3 gap-y-4 pb-6">
        <AnimatePresence initial={false}>
          {g.joined && justJoined && (
            <motion.div
              key="you"
              layout
              initial={{ opacity: 0, scale: reduce ? 1 : 0.85, x: reduce ? 0 : -12 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="text-center"
            >
              {myPhoto ? (
                <img src={myPhoto} alt="You" className="mx-auto size-14 rounded-full object-cover ring-2 ring-mint ring-offset-2 ring-offset-bg" />
              ) : (
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-mint-soft text-mint-deep ring-2 ring-mint ring-offset-2 ring-offset-bg">
                  <UsersRound size={20} />
                </span>
              )}
              <p className="mt-1 truncate text-[11px] font-semibold text-mint-deep">You</p>
            </motion.div>
          )}
        </AnimatePresence>
        {g.members.map((m, i) => (
          <motion.div
            key={m.id}
            layout={!reduce}
            initial={{ opacity: 0, y: reduce ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE, delay: Math.min(i * 0.03, 0.3), layout: { duration: 0.3, ease: EASE } }}
            className="text-center"
          >
            <img src={m.photo} alt={m.name} className="mx-auto size-14 rounded-full border border-line object-cover" />
            <p className="mt-1 truncate text-[11px] font-medium text-ink-soft">{m.name.split(" ")[0]}</p>
            {m.role === "admin" && <p className="text-[10px] font-semibold text-mint-deep">Host</p>}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
