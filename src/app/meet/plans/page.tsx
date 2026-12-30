"use client";

import { CityLaunch } from "@/components/CityLaunch";
import { QuickMeetup } from "@/components/QuickMeetup";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CalendarDays, Check, ChevronRight, Compass, List, Loader2, LocateFixed, Map as MapIcon, MapPin, Plus, Sparkles, UsersRound } from "lucide-react";
import { SponsoredPlan } from "@/components/SponsoredPlan";
import dynamic from "next/dynamic";

// maplibre is big: it loads only when the map view is opened
const PlansMap = dynamic(() => import("@/components/PlansMap").then((m) => m.PlansMap), {
  ssr: false,
  loading: () => <div role="status" aria-label="Loading map" className="skeleton h-[62dvh] w-full rounded-[28px]" />,
});
import { Skeleton } from "@/components/Skeleton";
import { Avatars, Tick, WhenChip } from "@/components/ui";
import { dayBucket, groupByDay } from "@/lib/when";
import { WeekDots, nextFromRhythm } from "../groups/rhythm";
import { haptic } from "@/lib/haptics";
import { RADII, type Radius } from "@/lib/geo";
import { locateMe } from "@/lib/locate";
import { plansCache, type Group, type Plan, type You } from "./cache";
import { Oops, errorOf, useOops } from "./oops";
import { RetryCard } from "@/components/RetryCard";

// Plans answers three different questions, so each gets its own tab:
//   Going   what's on my calendar (plans I said yes to, and my groups' next meetups)
//   Explore what's happening in the city I could join (as a list, or on the map)
//   Groups  the weekly groups I belong to, and ones I could join
const TABS = [
  { k: "going", label: "Going" },
  { k: "explore", label: "Explore" },
  { k: "groups", label: "Groups" },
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

/** Old links (?tab=groups, ?tab=map, ?tab=upcoming) still land in the right place. */
function readTab(q: string | null): { tab: TabKey; map: boolean } {
  if (q === "groups" || q === "crews") return { tab: "groups", map: false };
  if (q === "map") return { tab: "explore", map: true };
  if (q === "explore" || q === "upcoming") return { tab: "explore", map: false };
  return { tab: "going", map: false };
}

function Plans() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const { tab, map } = readTab(params.get("tab"));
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
  const openPerk = useCallback((id: string) => router.push(`/meet/perks/${id}`), [router]);
  // How far Explore looks around you: 5 or 10 km, remembered on this device.
  // (only read once plans have loaded, so the server render never depends on it)
  const [radius, setRadiusState] = useState<Radius>(() =>
    typeof window !== "undefined" ? RADII.find((r) => String(r) === localStorage.getItem("spot_radius")) ?? plansCache.you?.radius ?? 10 : 10,
  );
  const [locating, setLocating] = useState(false);
  const [locErr, setLocErr] = useState("");
  const [plansFailed, setPlansFailed] = useState(false);
  const [groupsFailed, setGroupsFailed] = useState(false);

  const load = useCallback((r: Radius) => {
    return fetch(`/api/meet/plans?radius=${r}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((d) => {
        setPlansFailed(false);
        plansCache.plans = d.plans ?? [];
        plansCache.weekCount = d.weekCount ?? null;
        plansCache.you = d.you ?? null;
        setPlans(plansCache.plans);
        setWeekCount(plansCache.weekCount);
        setYou(plansCache.you);
      })
      .catch(() => {
        setPlansFailed(true);
        setPlans((p) => p ?? []);
      });
  }, []);

  useEffect(() => {
    load(radius);
    // first visit only; changing the radius loads on its own
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const setRadius = (r: Radius) => {
    if (r === radius) return;
    haptic("tick");
    localStorage.setItem("spot_radius", String(r));
    setRadiusState(r);
    load(r);
  };

  const relocate = async () => {
    setLocating(true);
    setLocErr("");
    try {
      await locateMe();
      await load(radius);
      haptic("success");
    } catch (e) {
      setLocErr((e as Error).message);
      haptic("warning");
    } finally {
      setLocating(false);
    }
  };

  // Groups load up front: Going needs your groups' next meetups, and switching tabs never shows an empty frame.
  const loadGroups = useCallback(() => {
    fetch("/api/meet/groups")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        setGroups(() => d.groups ?? []);
        setGroupsFailed(false);
      })
      .catch(() => {
        setGroupsFailed(true);
        setGroups((g) => g ?? []);
      });
  }, [setGroups]);
  useEffect(() => loadGroups(), [loadGroups]);

  const go = (k: TabKey, asMap = false) => {
    const q = k === "going" ? "" : k === "explore" && asMap ? "?tab=map" : `?tab=${k}`;
    router.replace(`${path}${q}`, { scroll: false });
  };

  const mine = plans?.filter((p) => p.imIn) ?? [];
  const myCrews = groups?.filter((g) => g.joined) ?? [];
  const week = weekCount ?? 0;
  const context = !plans
    ? "\u00a0"
    : tab === "going"
      ? mine.length
        ? `You're in ${mine.length} ${mine.length === 1 ? "plan" : "plans"}${myCrews.length ? ` · ${myCrews.length} ${myCrews.length === 1 ? "group" : "groups"}` : ""}`
        : "Nothing on your calendar yet"
      : tab === "groups" && groups
        ? `${groups.length} ${groups.length === 1 ? "group meets" : "groups meet"} around ${you?.city || "you"} every week`
        : you?.located
          ? `${week} ${week === 1 ? "plan" : "plans"} within ${radius} km this week`
          : `${week} ${week === 1 ? "plan" : "plans"} in ${you?.city || "your city"} this week`;
  // The map opens on the first pins it gets, so lead with the plans nearest you.
  // Explore only shows what's inside the radius; your far-off plans still live in Going.
  const nearPlans = useMemo(() => plans?.filter((p) => p.near) ?? [], [plans]);
  const mapPlans = useMemo(() => [...nearPlans].sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity)), [nearPlans]);

  return (
    <div className="pt-3">
      <header className="px-4">
        <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight text-ink">Plans</h1>
        <p className="mt-2 text-[14px] text-ink-soft">{context}</p>
      </header>

      <div role="tablist" aria-label="Plans view" className="mx-4 mt-4 flex rounded-full bg-surface-2 p-1">
        {TABS.map((t) => {
          const on = tab === t.k;
          const badge = t.k === "going" ? mine.length : t.k === "groups" ? myCrews.length : 0;
          return (
            <button
              key={t.k}
              role="tab"
              aria-selected={on}
              onClick={() => {
                if (tab !== t.k) haptic("tick");
                go(t.k);
              }}
              className={`press relative flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold transition-colors duration-200 ${on ? "text-ink" : "text-ink-soft"}`}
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
              {badge > 0 && <span className={`tnum relative text-[12px] ${on ? "text-mint-deep" : "text-ink-faint"}`}>{badge}</span>}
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
          {tab === "groups" && groupsFailed && !groups?.length ? (
            <RetryCard title="Couldn't load groups" className="mx-4 mt-5" onRetry={() => { setGroupsFailed(false); setGroups(() => null); loadGroups(); }} />
          ) : tab !== "groups" && plansFailed && !plans?.length ? (
            <RetryCard title="Couldn't load plans" className="mx-4 mt-5" onRetry={() => { setPlansFailed(false); setPlans(null); load(radius); }} />
          ) : tab === "groups" ? (
            <GroupsList groups={groups} setGroups={setGroups} />
          ) : !plans ? (
            <PlansListSkeleton />
          ) : tab === "going" ? (
            <Going plans={mine} crews={myCrews} onExplore={() => go("explore")} />
          ) : (
            <>
              {/* start something small in two taps */}
              {!map && <QuickMeetup />}
              <NearBar you={you} radius={radius} setRadius={setRadius} locating={locating} locErr={locErr} onLocate={relocate} />
              {nearPlans.length === 0 ? (
                <EmptyPlans radius={you?.located ? radius : null} widen={RADII.find((r) => r > radius)} onWiden={setRadius} />
              ) : (
                <Explore plans={nearPlans} map={map} mapPlans={mapPlans} onPick={openPlan} onPerk={openPerk} setMap={(m) => go("explore", m)} />
              )}
              {/* a city that's just starting says so, and hands you an invite */}
              <CityLaunch />
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ---------- Going: your own agenda ---------- */

type AgendaItem =
  | { kind: "plan"; at: string; plan: Plan }
  | { kind: "crew"; at: string; crew: Group };

function Going({ plans, crews, onExplore }: { plans: Plan[]; crews: Group[]; onExplore: () => void }) {
  // Your groups' next meetups join the agenda unless you already said yes to that session.
  const items = useMemo<AgendaItem[]>(() => {
    const inIds = new Set(plans.map((p) => p.id));
    const crewItems = crews.flatMap<AgendaItem>((g) => {
      if (g.next && inIds.has(g.next.id)) return [];
      const at = g.next?.startAt ?? nextFromRhythm(g.recurringDays, g.recurringTime)?.toISOString();
      return at ? [{ kind: "crew", at, crew: g }] : [];
    });
    return [...plans.map<AgendaItem>((p) => ({ kind: "plan", at: p.startAt, plan: p })), ...crewItems].sort((a, b) => +new Date(a.at) - +new Date(b.at));
  }, [plans, crews]);

  if (!items.length)
    return (
      <div className="pop-in mx-4 mt-6 overflow-hidden rounded-[28px] bg-mint-soft px-6 py-9 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-mint text-white" style={{ boxShadow: "var(--shadow-mint)" }}>
          <CalendarDays size={26} />
        </span>
        <p className="mx-auto mt-4 max-w-[26ch] font-display text-[20px] font-semibold leading-snug text-ink">Your week is wide open</p>
        <p className="mx-auto mt-1.5 max-w-[30ch] text-[14px] text-ink-soft">Say yes to a plan or join a group and it lands here.</p>
        <div className="mt-5 flex justify-center gap-2">
          <button onClick={onExplore} className="press flex items-center gap-1.5 rounded-full bg-mint px-5 py-2.5 text-[14px] font-semibold text-white" style={{ boxShadow: "var(--shadow-mint)" }}>
            <Compass size={16} /> Explore plans
          </button>
          <Link href="/meet/create" className="press flex items-center gap-1.5 rounded-full bg-surface px-4 py-2.5 text-[14px] font-semibold text-ink">
            <Plus size={16} /> Start one
          </Link>
        </div>
      </div>
    );

  const [first, ...later] = items;
  const sections = groupByDay(later, (i) => i.at);

  return (
    <div className="px-4">
      <NextUp item={first} />
      {sections.length > 0 && (
        <ol className="mt-2" aria-label="Later on your calendar">
          {sections.map((s) => (
            <li key={s.day}>
              <h2 className="sticky top-[56px] z-20 bg-bg/85 pb-2 pt-5 font-display text-[18px] font-semibold text-ink backdrop-blur-xl">{s.day}</h2>
              <ol className="relative ml-[7px] space-y-3 border-l-2 border-dashed border-line-strong pl-5">
                {s.items.map((i) => (
                  <AgendaRow key={i.kind + (i.kind === "plan" ? i.plan.id : i.crew.id)} item={i} />
                ))}
              </ol>
            </li>
          ))}
        </ol>
      )}
      <button onClick={onExplore} className="press mt-8 flex w-full items-center gap-3 rounded-2xl border border-dashed border-line-strong px-3.5 py-3 text-left">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint-soft text-mint-deep">
          <Compass size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold text-ink">Find more to do</span>
          <span className="block text-[12.5px] text-ink-soft">Browse every plan in the city, or see them on the map</span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-ink-faint" />
      </button>
    </div>
  );
}

const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });

/** The very next thing on your calendar, as a ticket: date stub on the left, the plan on the right. */
function NextUp({ item }: { item: AgendaItem }) {
  const isPlan = item.kind === "plan";
  const d = new Date(item.at);
  const href = isPlan ? `/meet/plans/${item.plan.id}` : item.crew.next ? `/meet/plans/${item.crew.next.id}` : `/meet/groups/${item.crew.id}`;
  const cover = isPlan ? item.plan.cover : item.crew.cover;
  const title = isPlan ? item.plan.title : item.crew.name;
  const where = isPlan ? item.plan.venue || item.plan.neighborhood : item.crew.neighborhood;
  const faces = isPlan ? item.plan.faces : item.crew.faces;
  const going = isPlan ? item.plan.going : item.crew.next?.going ?? item.crew.memberCount;
  return (
    <Link href={href} className="press lift group mt-5 block">
      <h2 className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-mint-deep">Next up</h2>
      <div className="relative flex overflow-hidden rounded-[28px] bg-hero text-white" style={{ boxShadow: "var(--shadow-pop)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cover} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover opacity-45 transition-transform duration-500 [@media(hover:hover)]:group-hover:scale-[1.03]" />
        <div className="absolute inset-0 bg-gradient-to-r from-hero via-hero/80 to-hero/30" />
        {/* date stub */}
        <div className="relative flex w-[84px] shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-white/25 py-5">
          <span className="text-[12px] font-semibold uppercase tracking-wide text-white/70">{d.toLocaleDateString("en-IN", { weekday: "short" })}</span>
          <span className="tnum font-display text-[40px] font-semibold leading-none">{d.getDate()}</span>
          <span className="mt-0.5 text-[12px] text-white/70">{d.toLocaleDateString("en-IN", { month: "short" })}</span>
          {/* ticket notches */}
          <span aria-hidden className="absolute -right-[9px] -top-[9px] size-4 rounded-full bg-bg" />
          <span aria-hidden className="absolute -bottom-[9px] -right-[9px] size-4 rounded-full bg-bg" />
        </div>
        <div className="relative min-w-0 flex-1 p-4 pl-4">
          <WhenChip start={item.at} durationMins={isPlan ? item.plan.durationMins : item.crew.next?.durationMins} />
          <h3 className="mt-2.5 line-clamp-2 font-display text-[22px] font-semibold leading-tight">{title}</h3>
          <p className="mt-1 truncate text-[13px] text-white/75">
            {clock(item.at)} · {where}
          </p>
          <div className="mt-3 flex items-center gap-2">
            {faces.length > 0 && <Avatars photos={faces} total={going} max={4} size={24} ring="ring-hero" />}
            <span className="text-[12.5px] font-semibold text-white/85">
              {isPlan ? (
                <>
                  <Tick n={going} /> going
                </>
              ) : (
                "Your group meets"
              )}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function AgendaRow({ item }: { item: AgendaItem }) {
  const isPlan = item.kind === "plan";
  const href = isPlan ? `/meet/plans/${item.plan.id}` : item.crew.next ? `/meet/plans/${item.crew.next.id}` : `/meet/groups/${item.crew.id}`;
  const cover = isPlan ? item.plan.cover : item.crew.cover;
  const title = isPlan ? item.plan.title : item.crew.name;
  const where = isPlan ? item.plan.venue || item.plan.neighborhood : item.crew.neighborhood;
  return (
    <li className="relative">
      {/* timeline dot: solid for plans you're in, hollow for a group meetup you haven't said yes to */}
      <span
        aria-hidden
        className={`absolute -left-[29px] top-1/2 size-3.5 -translate-y-1/2 rounded-full ring-4 ring-bg ${isPlan ? "bg-mint" : "border-2 border-mint bg-bg"}`}
      />
      <Link href={href} className="press flex items-center gap-3 rounded-3xl bg-surface p-2.5 pr-3.5" style={{ boxShadow: "var(--shadow-card)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cover} alt="" loading="lazy" className="size-14 shrink-0 rounded-2xl object-cover" />
        <div className="min-w-0 flex-1">
          <p className="tnum text-[12.5px] font-semibold text-mint-deep">{clock(item.at)}</p>
          <p className="truncate text-[15px] font-semibold text-ink">{title}</p>
          <p className="truncate text-[12.5px] text-ink-soft">{where}</p>
        </div>
        {isPlan ? (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-mint-soft px-2.5 py-1 text-[12px] font-semibold text-mint-deep">
            <Check size={12} strokeWidth={3} /> In
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[12px] font-semibold text-ink-soft">
            <UsersRound size={12} /> Group
          </span>
        )}
      </Link>
    </li>
  );
}

/* ---------- Explore: what's happening near you, as a list or a map ---------- */

/** Where Explore is looking: your area, 5 or 10 km around it, and a way to update your location. */
function NearBar({
  you,
  radius,
  setRadius,
  locating,
  locErr,
  onLocate,
}: {
  you: You | null;
  radius: Radius;
  setRadius: (r: Radius) => void;
  locating: boolean;
  locErr: string;
  onLocate: () => void;
}) {
  const reduce = useReducedMotion();
  if (you && !you.located) {
    return (
      <div className="mx-4 mt-4 rounded-3xl bg-mint-soft p-4">
        <p className="text-[15px] font-semibold text-ink">See plans within 10 km of you</p>
        <p className="mt-0.5 text-[13px] text-ink-soft">Share your location and Explore shows what&apos;s close. Until then you see all of {you.city || "your city"}.</p>
        <button
          onClick={onLocate}
          disabled={locating}
          className="press mt-3 flex h-10 items-center gap-1.5 rounded-full bg-mint px-4 text-[13.5px] font-semibold text-white disabled:opacity-70"
          style={{ boxShadow: "var(--shadow-mint)" }}
        >
          {locating ? <Loader2 size={15} className="animate-spin" /> : <LocateFixed size={15} />} Use my location
        </button>
        {locErr && <p role="alert" className="mt-2 text-[12.5px] font-semibold text-rose">{locErr}</p>}
      </div>
    );
  }
  return (
    <div className="mx-4 mt-4">
      <div className="flex items-center gap-2">
        <button
          onClick={onLocate}
          disabled={locating}
          aria-label="Update my location"
          className="press flex min-w-0 flex-1 items-center gap-1.5 text-left text-[13px] text-ink-soft"
        >
          {locating ? <Loader2 size={14} className="shrink-0 animate-spin text-mint-deep" /> : <MapPin size={14} className="shrink-0 text-mint-deep" />}
          <span className="truncate">
            Near <span className="font-semibold text-ink">{you?.place || "you"}</span>
          </span>
          <LocateFixed size={12} className="shrink-0 text-ink-faint" />
        </button>
        <div role="radiogroup" aria-label="How far" className="flex shrink-0 rounded-full border border-line bg-surface p-0.5">
          {RADII.map((r) => {
            const on = radius === r;
            return (
              <button
                key={r}
                role="radio"
                aria-checked={on}
                onClick={() => setRadius(r)}
                className={`press relative h-8 rounded-full px-2.5 text-[12.5px] font-semibold transition-colors ${on ? "text-white" : "text-ink-soft"}`}
              >
                {on && (
                  <motion.span
                    layoutId="explore-radius"
                    className="absolute inset-0 rounded-full bg-mint"
                    transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.3, bounce: 0.15 }}
                  />
                )}
                <span className="tnum relative">{r} km</span>
              </button>
            );
          })}
        </div>
      </div>
      {locErr && <p role="alert" className="mt-1.5 text-[12.5px] font-semibold text-rose">{locErr}</p>}
    </div>
  );
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function Explore({
  plans,
  map,
  mapPlans,
  onPick,
  onPerk,
  setMap,
}: {
  plans: Plan[];
  map: boolean;
  mapPlans: Plan[];
  onPick: (id: string) => void;
  onPerk: (id: string) => void;
  setMap: (m: boolean) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <div>
      <div className="mx-4 mt-4 flex items-center justify-between">
        <p className="text-[13px] font-semibold text-ink-soft">{map ? "Tap a photo to peek at the plan" : "Pick a day, or see them all"}</p>
        <div role="group" aria-label="Show as" className="flex rounded-full border border-line bg-surface p-0.5">
          {(
            [
              [false, "List", List],
              [true, "Map", MapIcon],
            ] as const
          ).map(([m, label, Icon]) => {
            const on = map === m;
            return (
              <button
                key={label}
                aria-pressed={on}
                onClick={() => {
                  if (!on) haptic("tick");
                  setMap(m);
                }}
                className={`press relative flex h-8 items-center gap-1 rounded-full px-2.5 text-[12.5px] font-semibold transition-colors ${on ? "text-white" : "text-ink-soft"}`}
              >
                {on && (
                  <motion.span
                    layoutId="explore-view"
                    className="absolute inset-0 rounded-full bg-ink"
                    transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.3, bounce: 0.15 }}
                  />
                )}
                <Icon size={14} className="relative" />
                <span className="relative">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
      {map ? (
        <div className="mt-3 px-4">
          <PlansMap plans={mapPlans} onPick={onPick} onPerk={onPerk} />
        </div>
      ) : (
        <Upcoming plans={plans} />
      )}
    </div>
  );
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
      <div className="no-bar mt-1 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 py-2" role="tablist" aria-label="Pick a day">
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
                  <PlanCard p={p} first={si === 0 && p.id === firstId} />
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

function PlanCard({ p, first = false }: { p: Plan; first?: boolean }) {
  const nearlyFull = p.capacity > 0 && p.spotsLeft > 0 && p.spotsLeft / p.capacity <= 0.25;
  const where = p.venue || p.neighborhood;
  return (
    <Link href={`/meet/plans/${p.id}`} className="press lift group block rounded-[28px]">
      <div className="relative aspect-[16/10] overflow-hidden rounded-[28px] bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={p.cover}
          alt=""
          {...(first ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
          decoding="async"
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
          <span className="min-w-0 truncate text-[13px] font-semibold text-white">
            {p.friendsGoing ?? (
              <>
                <Tick n={p.going} /> going
              </>
            )}
          </span>
        </div>
      </div>
      <div className="px-1 pt-3">
        <h3 className="font-display text-[20px] font-semibold leading-tight text-ink">{p.title}</h3>
        <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[13.5px] text-ink-soft">
          <span className="truncate">{where}</span>
          {p.venue && p.neighborhood && <span className="shrink-0 text-ink-faint">· {p.neighborhood}</span>}
          {p.km != null && (
            <span className="tnum shrink-0 text-ink-faint">· {p.km < 1 ? "<1" : p.km.toFixed(p.km < 10 ? 1 : 0)} km</span>
          )}
          <span className="shrink-0 text-ink-faint">·</span>
          <span className={`tnum shrink-0 ${nearlyFull ? "font-semibold text-[#9a4506]" : p.spotsLeft === 0 ? "text-ink-faint" : ""}`}>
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
      if (r.ok) {
        if (!next && (await r.json().catch(() => null))?.closed) {
          setGroups((cur) => cur?.filter((x) => x.id !== g.id) ?? cur);
          oops("That group closed because you were its last member.");
        }
        return;
      }
      oops(await errorOf(r, fail));
    } catch {
      oops(fail);
    }
    flip(!next);
  }
  // a group you just left from its own page closed behind you
  const loaded = groups !== null;
  useEffect(() => {
    const note = loaded && sessionStorage.getItem("spot:groups-note");
    if (!note) return;
    sessionStorage.removeItem("spot:groups-note");
    oops(note);
  }, [loaded, oops]);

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
      <>
        <Oops msg={msg} />
        <Empty Icon={UsersRound} text="No groups meet near you yet." action={{ href: "/meet/create", label: "Start a plan" }} />
      </>
    );

  const joined = groups.filter((g) => g.joined);
  const open = groups.filter((g) => !g.joined);
  return (
    <>
      <Oops msg={msg} />
      {joined.length > 0 && (
        <section aria-label="Your groups" className="mt-5 px-4">
          <h2 className="px-1 pb-3 font-display text-[20px] font-semibold text-ink">
            Your groups <span className="tnum text-[14px] font-medium text-ink-faint">{joined.length}</span>
          </h2>
          <div className="stagger space-y-5">
            {joined.map((g) => (
              <CrewCard key={g.id} g={g} onToggle={joinToggle} reduce={!!reduce} />
            ))}
          </div>
        </section>
      )}
      {open.length > 0 && (
        <section aria-label="Find a group" className="mt-7 px-4">
          <h2 className="px-1 font-display text-[20px] font-semibold text-ink">{joined.length ? "Find another group" : "Find a group"}</h2>
          <p className="px-1 pb-3 pt-0.5 text-[13px] text-ink-soft">Picked from your friends, your interests and where you are</p>
          <div className="stagger space-y-5">
            {open.map((g) => (
              <CrewCard key={g.id} g={g} onToggle={joinToggle} reduce={!!reduce} />
            ))}
          </div>
        </section>
      )}
      <section aria-label="Start a group" className="mt-6 px-4">
        <Link href="/meet/groups/new" className="press flex items-center gap-3 rounded-3xl border border-dashed border-line-strong p-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mint-soft text-mint-deep"><Plus size={20} /></span>
          <span className="min-w-0">
            <span className="block text-[15px] font-semibold text-ink">Can&apos;t find your kind of group?</span>
            <span className="block text-[13px] text-ink-soft">Start one. People nearby who are into it will see it.</span>
          </span>
        </Link>
      </section>
    </>
  );
}

function CrewCard({ g, onToggle, reduce }: { g: Group; onToggle: (g: Group) => void; reduce: boolean }) {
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
              {g.km != null && <span className="tnum"> · {g.km} km</span>}
            </span>
          </div>
          {!g.joined && g.why && (
            <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-2.5 py-1 text-[12.5px] font-semibold text-mint-deep">
              {g.friendsIn > 0 ? <UsersRound size={13} /> : <Sparkles size={13} />}
              {g.why}
            </p>
          )}
          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line pt-3.5">
            <WeekDots days={g.recurringDays} size={20} />
            <button
              onClick={(e) => {
                e.preventDefault();
                onToggle(g);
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

function EmptyPlans({ radius, widen, onWiden }: { radius: number | null; widen?: Radius; onWiden: (r: Radius) => void }) {
  const text = radius
    ? `Nothing within ${radius} km this week. Post a plan and people nearby can jump in.`
    : "Nothing on the calendar this week. Post a plan and people nearby can jump in.";
  return (
    <>
      <Empty Icon={CalendarDays} text={text} action={{ href: "/meet/create", label: "Start a plan" }} />
      {widen && (
        <button onClick={() => onWiden(widen)} className="press mx-auto -mt-4 block py-2 text-[13.5px] font-semibold text-mint-deep">
          Look within {widen} km instead
        </button>
      )}
    </>
  );
}
