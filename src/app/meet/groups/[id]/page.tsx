"use client";

import { smallCover } from "@/lib/covers";
import { useProfile } from "../../profile";
import Link from "next/link";
import { ContextAd } from "@/components/ContextAd";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, CalendarDays, Share2, UsersRound, Flame, Plus, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import { Avatars, Tick, WhenChip } from "@/components/ui";
import { WeekDots, cadenceLabel, nextFromRhythm } from "../rhythm";
import { haptic } from "@/lib/haptics";
import { Oops, errorOf, useOops } from "../../plans/oops";
import { RetryCard } from "@/components/RetryCard";
import { ConfirmSheet } from "@/components/ConfirmSheet";

const EASE = [0.23, 1, 0.32, 1] as const;

type Session = { id: string; title: string; startAt: string; durationMins: number; cover: string; venue: string; going: number; spotsLeft: number };
type Member = { id: string; name: string; role: string; photo: string; attendance: number };
type Detail = {
  id: string;
  name: string;
  category: string;
  categoryId: string;
  neighborhood: string;
  description: string;
  womenOnly: boolean;
  memberCount: number;
  cover: string;
  recurringDays: string[];
  recurringTime: string;
  sessions: Session[];
  joined: boolean;
  members: Member[];
};

const TABS = ["About", "Schedule", "Members"] as const;
type Tab = (typeof TABS)[number];

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export default function GroupDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [g, setG] = useState<Detail | null | "missing" | "failed">(null);
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("About");
  // Set only when you join here, so your tile slides into the member grid; on reload the API lists you itself.
  const [justJoined, setJustJoined] = useState(false);
  const reduce = useReducedMotion();
  const [msg, oops] = useOops();

  const load = useCallback(
    () =>
      fetch(`/api/meet/groups/${id}`)
        .then(async (r) => {
          if (r.status === 404) return setG("missing");
          if (!r.ok) throw new Error();
          setG(await r.json());
        })
        .catch(() => setG((cur) => (cur === null || cur === "failed" ? "failed" : cur))),
    [id],
  );
  useEffect(() => {
    load();
  }, [id, load]);
  const myPhoto = useProfile().profile?.photo ?? "";

  async function toggle() {
    if (!g || typeof g === "string" || busy) return;
    setBusy(true);
    const next = !g.joined;
    haptic(next ? "success" : "tick");
    setG({ ...g, joined: next, memberCount: g.memberCount + (next ? 1 : -1) });
    setJustJoined(next);
    const fail = next ? "Couldn't join. Try again." : "Couldn't leave. Try again.";
    try {
      const r = await fetch(`/api/meet/groups/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: next ? "join" : "leave" }),
      });
      if (!r.ok) {
        setG(g);
        setJustJoined(false);
        oops(await errorOf(r, fail, 200));
      } else if (!next && (await r.json().catch(() => null))?.closed) {
        // you were the last member: the group is gone, so go back to the list with a note
        sessionStorage.setItem("spot:groups-note", "That group closed because you were its last member.");
        router.replace("/meet/plans?tab=groups");
      }
    } catch {
      setG(g);
      setJustJoined(false);
      oops(fail);
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: g && typeof g !== "string" ? g.name : "Spot group", url: location.href });
      else await navigator.clipboard.writeText(location.href);
    } catch {}
  }

  const glass = "press grid size-10 place-items-center rounded-full bg-black/25 text-white backdrop-blur-md";

  if (g === null) {
    return (
      <div role="status" aria-label="Loading group">
        <Skeleton className="h-[40vh] w-full rounded-none" />
        <div className="-mt-10 space-y-3 px-4">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="mt-4 h-40 w-full rounded-[28px]" />
        </div>
      </div>
    );
  }

  if (g === "failed") {
    return (
      <div className="px-4 pt-3">
        <button onClick={() => router.back()} aria-label="Back" className="press grid size-10 place-items-center rounded-full bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-card)" }}>
          <ArrowLeft size={18} />
        </button>
        <div className="mt-10">
          <RetryCard title="Couldn't load this group" className="mx-0" onRetry={() => { setG(null); load(); }} />
        </div>
      </div>
    );
  }

  if (g === "missing") {
    return (
      <div className="pop-in mt-16 flex flex-col items-center px-6 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-surface-2 text-ink-soft">
          <UsersRound size={26} />
        </span>
        <p className="mt-4 max-w-[28ch] text-[15px] text-ink-soft">This group no longer exists.</p>
        <Link href="/meet/plans?tab=groups" className="press mt-5 rounded-full bg-mint px-5 py-2.5 text-[14px] font-semibold text-white">
          See other groups
        </Link>
      </div>
    );
  }

  // Next session from the weekly rhythm, matched to a posted plan on the same day when there is one.
  const rhythmNext = nextFromRhythm(g.recurringDays, g.recurringTime);
  const matched = rhythmNext ? g.sessions.find((s) => sameDay(new Date(s.startAt), rhythmNext)) : g.sessions[0];
  const nextAt = matched?.startAt ?? rhythmNext?.toISOString() ?? g.sessions[0]?.startAt;
  const regulars = [...g.members].sort((a, b) => b.attendance - a.attendance).slice(0, 3);
  const faces = g.members.slice(0, 5).map((m) => m.photo);
  // "Post it" opens Create with this session filled in and linked to the group
  const postHref = `/meet/create?${new URLSearchParams({
    category: g.categoryId,
    groupId: g.id,
    title: g.name,
    ...(nextAt ? { startAt: nextAt } : {}),
  })}`;

  return (
    <div className="pb-6">
      <Oops msg={msg} />
      <AnimatePresence>
        {leaving && (
          <ConfirmSheet
            title={`Leave ${g.name}?`}
            body="You'll stop seeing its sessions. If you're the only host, the group passes to another member, or closes if nobody else is in it."
            confirm="Leave group"
            keep="Stay"
            onClose={() => setLeaving(false)}
            onConfirm={async () => {
              setLeaving(false);
              await toggle();
              return null;
            }}
          />
        )}
      </AnimatePresence>
      <div className="relative h-[40vh] min-h-[300px] overflow-hidden">
        <motion.img
          src={g.cover}
          alt=""
          initial={{ opacity: 0, scale: reduce ? 1 : 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/45 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-bg via-bg/75 to-transparent" />
        <div className="absolute inset-x-4 top-3 flex items-center justify-between">
          <button onClick={() => router.back()} aria-label="Back" className={glass}>
            <ArrowLeft size={19} />
          </button>
          <button onClick={share} aria-label="Share group" className={glass}>
            <Share2 size={18} />
          </button>
        </div>
        <div className="rise absolute inset-x-4 bottom-1">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-full bg-surface/80 px-2.5 py-1 text-[12px] font-semibold text-ink-soft backdrop-blur">{g.category}</span>
            {g.womenOnly && <span className="rounded-full bg-rose-soft px-2.5 py-1 text-[12px] font-semibold text-rose">Women only</span>}
          </div>
          <h1 className="mt-2.5 font-display text-[32px] font-semibold leading-[1.05] tracking-tight text-ink text-balance">{g.name}</h1>
        </div>
      </div>

      <div className="px-4">
        <div className="mt-3 flex items-center gap-2.5">
          {faces.length > 0 && <Avatars photos={faces} total={g.memberCount} max={4} size={30} ring="ring-bg" />}
          <p className="min-w-0 flex-1 truncate text-[14px] text-ink-soft">
            <span className="font-semibold text-ink">
              <Tick n={g.memberCount} />
            </span>{" "}
            members · {g.neighborhood}
          </p>
        </div>

        <button
          onClick={() => (g.joined ? setLeaving(true) : toggle())}
          disabled={busy}
          aria-pressed={g.joined}
          className={`press mt-4 grid h-12 w-full place-items-center overflow-hidden rounded-full text-[15px] font-semibold transition-[background-color,color,box-shadow] duration-200 ${
            g.joined ? "bg-mint-soft text-mint-deep" : "bg-mint text-white"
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

        {/* the rhythm + next session: the one dark block on this screen */}
        {(g.recurringDays.length > 0 || nextAt) && (
          <div className="rise mt-5 rounded-[28px] bg-hero p-5 text-white" style={{ boxShadow: "var(--shadow-pop)" }}>
            {g.recurringDays.length > 0 && (
              <>
                <WeekDots days={g.recurringDays} onPhoto size={30} />
                <p className="mt-2.5 text-[13.5px] text-white/70">Meets {cadenceLabel(g.recurringDays, g.recurringTime)}</p>
                <div className="my-4 border-t border-white/10" />
              </>
            )}
            <p className="text-[12.5px] font-semibold text-[#3ddc91]">Next session</p>
            {nextAt && (
              <div className="mt-2 flex items-center gap-2">
                <WhenChip start={nextAt} durationMins={matched?.durationMins} />
              </div>
            )}
            <p className="mt-2 font-display text-[24px] font-semibold leading-tight">
              {matched?.title ?? (nextAt ? new Date(nextAt).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" }) : "")}
            </p>
            {matched ? (
              <div className="mt-4 flex items-center gap-3">
                <p className="flex-1 text-[13.5px] text-white/70">
                  <span className="tnum font-semibold text-white">{matched.going}</span> going
                  {matched.venue ? ` · ${matched.venue}` : ""}
                </p>
                <Link
                  href={`/meet/plans/${matched.id}`}
                  className="press flex h-10 shrink-0 items-center gap-1 rounded-full bg-mint px-4 text-[13.5px] font-semibold text-white"
                >
                  See plan <ChevronRight size={15} />
                </Link>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-3">
                <p className="flex-1 text-[13.5px] text-white/70">Nobody has posted this one yet.</p>
                <Link
                  href={postHref}
                  className="press flex h-10 shrink-0 items-center gap-1 rounded-full bg-white/10 px-4 text-[13.5px] font-semibold text-white"
                >
                  <Plus size={15} /> Post it
                </Link>
              </div>
            )}
          </div>
        )}

        <div role="tablist" aria-label="Group sections" className="mt-6 flex rounded-full bg-surface-2 p-1">
          {TABS.map((t) => {
            const on = tab === t;
            return (
              <button
                key={t}
                role="tab"
                aria-selected={on}
                onClick={() => {
                  if (tab !== t) haptic("tick");
                  setTab(t);
                }}
                className={`press relative h-10 flex-1 rounded-full text-[14px] font-semibold transition-colors duration-200 ${on ? "text-ink" : "text-ink-soft"}`}
              >
                {on && (
                  <motion.span
                    layoutId="group-tab"
                    className="absolute inset-0 rounded-full bg-surface"
                    style={{ boxShadow: "var(--shadow-card)" }}
                    transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.35, bounce: 0.15 }}
                  />
                )}
                <span className="relative">{t}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: reduce ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.22, ease: EASE }}
            className="mt-5"
          >
            {tab === "About" && (
              <div>
                {g.description && <p className="px-1 text-[15px] leading-relaxed text-ink-soft">{g.description}</p>}
                {regulars.some((r) => r.attendance > 0) && (
                  <div className="mt-5 rounded-3xl bg-mint-soft p-4">
                    <p className="flex items-center gap-1.5 text-[13px] font-semibold text-mint-deep">
                      <Flame size={15} /> Regulars this season
                    </p>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {regulars.map((m, i) => (
                        <div key={m.id} className="rounded-2xl bg-surface p-3 text-center">
                          <div className="relative mx-auto w-fit">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img loading="lazy" decoding="async" src={m.photo} alt="" className="size-12 rounded-full object-cover" />
                            <span className="tnum absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-mint text-[10px] font-semibold text-white ring-2 ring-surface">
                              {i + 1}
                            </span>
                          </div>
                          <p className="mt-1.5 truncate text-[12.5px] font-semibold text-ink">{m.name.split(" ")[0]}</p>
                          <p className="tnum text-[11.5px] text-ink-faint">{m.attendance} sessions</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {/* one ad that fits this group: a turf for box cricket, a bookshop for a book club */}
                <ContextAd interest={g.categoryId} className="mt-5" />
              </div>
            )}

            {tab === "Schedule" &&
              (g.sessions.length ? (
                <div className="stagger space-y-3">
                  {g.sessions.map((s) => (
                    <div key={s.id}>
                      <Link
                        href={`/meet/plans/${s.id}`}
                        className="press lift flex items-center gap-3 rounded-3xl bg-surface p-2.5 pr-4"
                        style={{ boxShadow: "var(--shadow-card)" }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img loading="lazy" decoding="async" src={smallCover(s.cover)} alt="" className="size-[72px] shrink-0 rounded-2xl object-cover" />
                        <div className="min-w-0 flex-1">
                          <WhenChip start={s.startAt} durationMins={s.durationMins} />
                          <p className="mt-1.5 truncate font-display text-[17px] font-semibold leading-tight text-ink">{s.title}</p>
                          <p className="mt-0.5 truncate text-[12.5px] text-ink-soft">
                            <span className="tnum">{s.going}</span> going{s.venue ? ` · ${s.venue}` : ""}
                          </p>
                        </div>
                        <ChevronRight size={17} className="shrink-0 text-ink-faint" />
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center px-6 py-8 text-center">
                  <span className="grid size-12 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
                    <CalendarDays size={22} />
                  </span>
                  <p className="mt-3 text-[14px] text-ink-soft">No sessions posted for the next 4 weeks.</p>
                  <Link href={postHref} className="press mt-4 rounded-full bg-mint px-4 py-2 text-[13.5px] font-semibold text-white">
                    Post one
                  </Link>
                </div>
              ))}

            {tab === "Members" && (
              <div className="grid grid-cols-4 gap-x-3 gap-y-4">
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
                        // eslint-disable-next-line @next/next/no-img-element
                        <img loading="lazy" decoding="async" src={myPhoto} alt="You" className="mx-auto size-16 rounded-full object-cover ring-2 ring-mint ring-offset-2 ring-offset-bg" />
                      ) : (
                        <span className="mx-auto grid size-16 place-items-center rounded-full bg-mint-soft text-mint-deep ring-2 ring-mint ring-offset-2 ring-offset-bg">
                          <UsersRound size={20} />
                        </span>
                      )}
                      <p className="mt-1.5 truncate text-[12px] font-semibold text-mint-deep">You</p>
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
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img loading="lazy" decoding="async"
                      src={m.photo}
                      alt=""
                      className={`mx-auto size-16 rounded-full object-cover ${m.role === "admin" ? "ring-2 ring-mint ring-offset-2 ring-offset-bg" : ""}`}
                    />
                    <p className="mt-1.5 truncate text-[12px] font-medium text-ink">{m.name.split(" ")[0]}</p>
                    <p className="text-[11px] text-ink-faint">{m.role === "admin" ? "Host" : m.attendance ? `${m.attendance} sessions` : "New"}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
