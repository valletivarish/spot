"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarDays, Check, ChevronRight, Building2, Plus, UsersRound } from "lucide-react";
import { SponsoredPlan } from "@/components/SponsoredPlan";
import { PlansMap } from "@/components/PlansMap";
import { Skeleton } from "@/components/Skeleton";
import { Avatars, Tick, WhenChip } from "@/components/ui";
import { dayBucket, groupByDay } from "@/lib/when";
import { WeekDots, nextFromRhythm } from "../groups/rhythm";
import { haptic } from "@/lib/haptics";
import { plansCache, type Group, type Plan, type You } from "./cache";
import { Oops, errorOf, useOops } from "./oops";

const TABS = [
  { k: "upcoming", label: "Upcoming" },
  { k: "groups", label: "Groups" },
  { k: "map", label: "Map" },
] as const;
type TabKey = (typeof TABS)[number]["k"];

const EASE = [0.16, 1, 0.3, 1] as const;

export default function PlansPage() {
  return (
    <Suspense fallback={<PlansSkeleton />}>
      <Plans />
    </Suspense>
  );
}

function Plans() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const q = params.get("tab");
  const tab: TabKey = q === "groups" || q === "map" ? q : "upcoming";
  // start from the last lists seen this session, so coming back to Plans never flashes a skeleton
  const [plans, setPlans] = useState<Plan[] | null>(plansCache.plans);
  const [groups, setGroupsState] = useState<Group[] | null>(plansCache.groups);
  const [weekCount, setWeekCount] = useState<number | null>(plansCache.weekCount);
  const [you, setYou] = useState<You | null>(plansCache.you);
  const setGroups = useCallback((f: (g: Group[] | null) => Group[] | null) => {
    setGroupsState((cur) => (plansCache.groups = f(cur)));
  }, []);
  // stable so PlansMap doesn't tear down and rebuild the map on every render
  const openPlan = useCallback((id: string) => router.push(`/meet/plans/${id}`), [router]);

  useEffect(() => {
    fetch("/api/meet/plans")
      .then((r) => r.json())
      .then((d) => {
        plansCache.plans = d.plans ?? [];
        plansCache.weekCount = d.weekCount ?? null;
        plansCache.you = d.you ?? null;
        setPlans(plansCache.plans);
        setWeekCount(plansCache.weekCount);
        setYou(plansCache.you);
      })
      .catch(() => setPlans((p) => p ?? []));
  }, []);

  // Groups load up front so switching tabs never shows an empty frame.
  useEffect(() => {
    fetch("/api/meet/groups")
      .then((r) => r.json())
      .then((d) => setGroups(() => d.groups ?? []))
      .catch(() => setGroups((g) => g ?? []));
  }, [setGroups]);

  const setTab = (k: TabKey) => router.replace(k === "upcoming" ? path : `${path}?tab=${k}`, { scroll: false });

  const mine = plans?.filter((p) => p.imIn).length ?? 0;
  const week = weekCount ?? 0;
  const context = !plans
    ? "\u00a0"
    : tab === "groups" && groups
      ? `${groups.length} ${groups.length === 1 ? "crew meets" : "crews meet"} every week`
      : `${week} ${week === 1 ? "plan" : "plans"} this week${mine ? ` · you're in ${mine}` : ""}`;
  // The map opens on the first pins it gets, so lead with the plans nearest you.
  const mapPlans = useMemo(() => {
    if (!plans || you?.lat == null || you.lng == null) return plans ?? [];
    const far = (p: Plan) => (p.lat == null || p.lng == null ? Infinity : Math.hypot(p.lat - you.lat!, p.lng - you.lng!));
    return [...plans].sort((a, b) => far(a) - far(b));
  }, [plans, you]);

  return (
    <div className="pt-3">
      <header className="px-4">
        <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight text-ink">Plans</h1>
        <p className="mt-2 text-[14px] text-ink-soft">{context}</p>
      </header>

      <div role="tablist" aria-label="Plans view" className="mx-4 mt-4 flex rounded-full bg-surface-2 p-1">
        {TABS.map((t) => {
          const on = tab === t.k;
          return (
            <button
              key={t.k}
              role="tab"
              aria-selected={on}
              onClick={() => {
                if (tab !== t.k) haptic("tick");
                setTab(t.k);
              }}
              className={`press relative h-10 flex-1 rounded-full text-[14px] font-semibold transition-colors duration-200 ${on ? "text-ink" : "text-ink-soft"}`}
            >
              {on && (
                <motion.span
                  layoutId="plans-seg"
                  className="absolute inset-0 rounded-full bg-surface"
                  style={{ boxShadow: "var(--shadow-card)" }}
                  transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.35, bounce: 0.15 }}
                />
              )}
              <span className="relative">{t.label}</span>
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
          transition={{ duration: 0.25, ease: EASE }}
        >
          {tab === "groups" ? (
            <GroupsList groups={groups} setGroups={setGroups} />
          ) : !plans ? (
            <PlansListSkeleton />
          ) : plans.length === 0 ? (
            <EmptyPlans />
          ) : tab === "map" ? (
            <div className="mt-4 px-4">
              <PlansMap plans={mapPlans} onPick={openPlan} />
            </div>
          ) : (
            <Upcoming plans={plans} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ---------- Upcoming ---------- */

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function Upcoming({ plans }: { plans: Plan[] }) {
  const reduce = useReducedMotion();
  const [day, setDay] = useState<string | null>(null); // null = whole week

  // The rail runs a week from today, stretched to reach the last plan (max two weeks).
  const rail = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const last = plans.reduce((m, p) => Math.max(m, +new Date(p.startAt)), 0);
    const span = Math.min(14, Math.max(7, Math.ceil((last - +today) / 864e5) + 1));
    const has = new Set(plans.map((p) => dayKey(new Date(p.startAt))));
    return Array.from({ length: span }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      return { key: dayKey(d), date: d, has: has.has(dayKey(d)) };
    });
  }, [plans]);

  const shown = day ? plans.filter((p) => dayKey(new Date(p.startAt)) === day) : plans;
  const sections = groupByDay(shown, (p) => p.startAt);
  const firstId = shown[0]?.id;

  return (
    <div>
      <div className="no-bar mt-2 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 py-2" role="tablist" aria-label="Pick a day">
        <RailPill on={day === null} onClick={() => {
          haptic("tick");
          setDay(null);
        }} top="All" big={String(plans.length)} dot={false} reduce={!!reduce} label="All days" />
        {rail.map((r, i) => (
          <RailPill
            key={r.key}
            on={day === r.key}
            disabled={!r.has}
            onClick={() => {
              haptic("tick");
              setDay(day === r.key ? null : r.key);
            }}
            top={i === 0 ? "Today" : r.date.toLocaleDateString("en-IN", { weekday: "short" })}
            big={String(r.date.getDate())}
            dot={r.has}
            reduce={!!reduce}
            label={dayBucket(r.date)}
          />
        ))}
      </div>

      <div className="mt-2">
        {sections.map((s, si) => (
          <section key={s.day} aria-label={s.day}>
            <div className="sticky top-[56px] z-20 flex items-baseline justify-between bg-bg/85 px-4 pb-2 pt-4 backdrop-blur-xl">
              <h2 className="font-display text-[22px] font-semibold leading-none text-ink">{s.day}</h2>
              <span className="text-[13px] text-ink-faint">
                <span className="tnum">{s.items.length}</span> {s.items.length === 1 ? "plan" : "plans"}
              </span>
            </div>
            <div className="stagger space-y-6 px-4 pt-2">
              {s.items.map((p) => (
                <div key={p.id}>
                  <PlanCard p={p} />
                  {/* one quiet sponsored slot, after the first plan of the week */}
                  {si === 0 && p.id === firstId && !day && (
                    <div className="mt-6">
                      <SponsoredPlan />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <Link
        href="/meet/spotlight"
        className="press mx-4 mt-8 flex items-center gap-3 rounded-2xl border border-line px-3.5 py-3 text-left"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-soft">
          <Building2 size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold text-ink">Spotlight in 3D</span>
          <span className="block text-[12.5px] text-ink-soft">Tour sponsored spots across the city</span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-ink-faint" />
      </Link>
    </div>
  );
}

function RailPill({
  on,
  disabled,
  onClick,
  top,
  big,
  dot,
  reduce,
  label,
}: {
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  top: string;
  big: string;
  dot: boolean;
  reduce: boolean;
  label: string;
}) {
  return (
    <button
      role="tab"
      aria-selected={on}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`press relative flex h-[74px] w-[54px] shrink-0 snap-start flex-col items-center justify-center rounded-[20px] transition-colors duration-200 disabled:opacity-45 ${
        on ? "text-white" : "bg-surface text-ink"
      }`}
      style={on ? undefined : { boxShadow: "var(--shadow-card)" }}
    >
      {on && (
        <motion.span
          layoutId="plans-day"
          className="absolute inset-0 rounded-[20px] bg-mint"
          style={{ boxShadow: "var(--shadow-mint)" }}
          transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.35, bounce: 0.15 }}
        />
      )}
      <span className={`relative text-[11px] font-semibold ${on ? "text-white/85" : "text-ink-faint"}`}>{top}</span>
      <span className="tnum relative mt-0.5 font-display text-[22px] font-semibold leading-none">{big}</span>
      <span className={`relative mt-1.5 size-1 rounded-full ${dot ? (on ? "bg-white" : "bg-mint") : "bg-transparent"}`} />
    </button>
  );
}

function PlanCard({ p }: { p: Plan }) {
  const nearlyFull = p.capacity > 0 && p.spotsLeft > 0 && p.spotsLeft / p.capacity <= 0.25;
  const where = p.venue || p.neighborhood;
  return (
    <Link href={`/meet/plans/${p.id}`} className="press lift group block rounded-[28px]">
      <div className="relative aspect-[16/10] overflow-hidden rounded-[28px] bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={p.cover}
          alt=""
          loading="lazy"
          className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out [@media(hover:hover)]:group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <WhenChip start={p.startAt} durationMins={p.durationMins} className="shadow-sm" />
          {p.imIn ? (
            <span className="pop-in inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-1 text-[12px] font-semibold text-white shadow-sm">
              <Check size={13} strokeWidth={3} /> You&apos;re in
            </span>
          ) : (
            <span className="rounded-full bg-black/25 px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-md">
              {p.womenOnly ? "Women only" : p.category}
            </span>
          )}
        </div>
        <div className="absolute inset-x-3.5 bottom-3 flex items-center gap-2">
          {p.faces.length > 0 && <Avatars photos={p.faces} total={p.going} max={4} size={28} ring="ring-black/30" />}
          <span className="text-[13px] font-semibold text-white">
            <Tick n={p.going} /> going
          </span>
        </div>
      </div>
      <div className="px-1 pt-3">
        <h3 className="font-display text-[20px] font-semibold leading-tight text-ink">{p.title}</h3>
        <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[13.5px] text-ink-soft">
          <span className="truncate">{where}</span>
          {p.venue && p.neighborhood && <span className="shrink-0 text-ink-faint">· {p.neighborhood}</span>}
          <span className="shrink-0 text-ink-faint">·</span>
          <span className={`tnum shrink-0 ${nearlyFull ? "font-semibold text-[#b45309]" : p.spotsLeft === 0 ? "text-ink-faint" : ""}`}>
            {p.spotsLeft === 0 ? "Full" : `${p.spotsLeft} ${p.spotsLeft === 1 ? "spot" : "spots"} left`}
          </span>
        </p>
        {nearlyFull && (
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full origin-left rounded-full bg-ember" style={{ transform: `scaleX(${p.going / p.capacity})` }} />
          </div>
        )}
      </div>
    </Link>
  );
}

/* ---------- Groups ---------- */

function GroupsList({ groups, setGroups }: { groups: Group[] | null; setGroups: (f: (g: Group[] | null) => Group[] | null) => void }) {
  const reduce = useReducedMotion();
  const [msg, oops] = useOops();

  async function joinToggle(g: Group) {
    const next = !g.joined;
    const flip = (on: boolean) =>
      setGroups((cur) => cur?.map((x) => (x.id === g.id ? { ...x, joined: on, memberCount: x.memberCount + (on ? 1 : -1) } : x)) ?? cur);
    haptic(next ? "success" : "tick");
    flip(next);
    const fail = next ? "Couldn't join. Try again." : "Couldn't leave. Try again.";
    try {
      const r = await fetch(`/api/meet/groups/${g.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: next ? "join" : "leave" }),
      });
      if (r.ok) return;
      oops(await errorOf(r, fail));
    } catch {
      oops(fail);
    }
    flip(!next);
  }

  if (!groups)
    return (
      <div role="status" aria-label="Loading groups" className="mt-5 space-y-5 px-4">
        {[0, 1].map((i) => (
          <div key={i} className="overflow-hidden rounded-[28px] bg-surface">
            <Skeleton className="h-36 w-full rounded-none" />
            <div className="space-y-2 p-4">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-3.5 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );

  if (!groups.length)
    return (
      <Empty Icon={UsersRound} text="No crews meet near you yet." action={{ href: "/meet/create", label: "Start a plan" }} />
    );

  return (
    <>
      <Oops msg={msg} />
      <div className="stagger mt-5 space-y-5 px-4">
        {groups.map((g) => {
          const nextAt = g.next?.startAt ?? nextFromRhythm(g.recurringDays, g.recurringTime)?.toISOString();
          return (
            <div key={g.id}>
              <Link
                href={`/meet/groups/${g.id}`}
                className="press lift group block overflow-hidden rounded-[28px] bg-surface"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <div className="relative h-36 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.cover} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full bg-black/25 px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-md">
                    {g.womenOnly ? "Women only" : g.category}
                  </span>
                </div>
                <div className="-mt-6 px-4 pb-4">
                  <h3 className="relative font-display text-[20px] font-semibold leading-tight text-ink">{g.name}</h3>
                  <div className="mt-2 flex items-center gap-2">
                    {g.faces.length > 0 && <Avatars photos={g.faces} total={g.memberCount} max={4} size={24} />}
                    <span className="text-[13px] text-ink-soft">
                      <span className="font-semibold text-ink">
                        <Tick n={g.memberCount} />
                      </span>{" "}
                      members · {g.neighborhood}
                    </span>
                  </div>
                  <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line pt-3.5">
                    <WeekDots days={g.recurringDays} size={20} />
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        joinToggle(g);
                      }}
                      aria-pressed={g.joined}
                      className={`press grid h-9 min-w-[76px] place-items-center overflow-hidden rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-200 ${
                        g.joined ? "bg-mint-soft text-mint-deep" : "bg-mint text-white"
                      }`}
                    >
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={g.joined ? "joined" : "join"}
                          initial={{ opacity: 0, y: reduce ? 0 : 8, filter: "blur(2px)" }}
                          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                          exit={{ opacity: 0, y: reduce ? 0 : -8, filter: "blur(2px)" }}
                          transition={{ duration: 0.2, ease: EASE }}
                          className="flex items-center gap-1"
                        >
                          {g.joined ? (
                            <>
                              <Check size={14} strokeWidth={3} /> Joined
                            </>
                          ) : (
                            "Join"
                          )}
                        </motion.span>
                      </AnimatePresence>
                    </button>
                  </div>
                  {nextAt && (
                    <p className="mt-3 flex items-center gap-2 text-[13px] text-ink-soft">
                      <span className="text-ink-faint">Next</span>
                      <WhenChip start={nextAt} durationMins={g.next?.durationMins} />
                      {g.next && g.next.going > 0 && (
                        <span>
                          <span className="tnum font-semibold text-ink">{g.next.going}</span> going
                        </span>
                      )}
                    </p>
                  )}
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ---------- states ---------- */

function PlansListSkeleton() {
  return (
    <div role="status" aria-label="Loading plans" className="px-4">
      <div className="mt-4 flex gap-2 overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-[74px] w-[54px] shrink-0 rounded-[20px]" />
        ))}
      </div>
      <Skeleton className="mt-6 h-6 w-28" />
      {[0, 1].map((i) => (
        <div key={i} className="mt-4">
          <Skeleton className="aspect-[16/10] w-full rounded-[28px]" />
          <Skeleton className="mt-3 h-5 w-2/3" />
          <Skeleton className="mt-2 h-3.5 w-1/2" />
        </div>
      ))}
    </div>
  );
}

function PlansSkeleton() {
  return (
    <div className="pt-3">
      <div className="px-4">
        <Skeleton className="h-9 w-28" />
        <Skeleton className="mt-2 h-4 w-48" />
        <Skeleton className="mt-4 h-12 w-full rounded-full" />
      </div>
      <PlansListSkeleton />
    </div>
  );
}

function Empty({ Icon, text, action }: { Icon: typeof CalendarDays; text: string; action: { href: string; label: string } }) {
  return (
    <div className="pop-in mx-4 mt-8 flex flex-col items-center px-6 py-10 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
        <Icon size={26} />
      </span>
      <p className="mt-4 max-w-[28ch] text-[15px] text-ink-soft">{text}</p>
      <Link
        href={action.href}
        className="press mt-5 flex items-center gap-1.5 rounded-full bg-mint px-5 py-2.5 text-[14px] font-semibold text-white"
        style={{ boxShadow: "var(--shadow-mint)" }}
      >
        <Plus size={16} /> {action.label}
      </Link>
    </div>
  );
}

function EmptyPlans() {
  return <Empty Icon={CalendarDays} text="Nothing on the calendar this week. Post a plan and people nearby can jump in." action={{ href: "/meet/create", label: "Start a plan" }} />;
}
