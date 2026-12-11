"use client";

import { useEffect, useState } from "react";
import { type Post } from "@/components/Board";
import Link from "next/link";
import { MessageCircle, Navigation, ArrowRight } from "lucide-react";
import { LocationPill } from "@/components/LocationPill";
import type { FeedAd } from "@/components/SponsoredCard";
import { AdCarousel } from "@/components/AdCarousel";
import { Skeleton } from "@/components/Skeleton";
import { groupRooms, placesLabel, type RoomGroup } from "@/lib/rooms";
import { Tick, LiveDot, Avatars, WhenChip, SectionHeader } from "@/components/ui";
import { whenLabel } from "@/lib/when";
import { haptic } from "@/lib/haptics";



function RailSkeleton({ w, h, round = "rounded-2xl" }: { w: string; h: string; round?: string }) {
  return (
    <section className="mt-8" aria-hidden>
      <Skeleton className="mx-4 mb-3 h-5 w-36" />
      <div className="flex gap-3 overflow-hidden px-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className={`${w} ${h} shrink-0 ${round}`} />
        ))}
      </div>
    </section>
  );
}

type Vibe = { id: string; title: string; topic: string; neighborhood: string; live: number; faces?: string[] };
type Plan = {
  id: string;
  title: string;
  venue: string;
  neighborhood: string;
  startAt: string;
  durationMins: number;
  cover: string;
  faces: string[];
  going: number;
  capacity: number;
  spotsLeft: number;
  imIn: boolean;
  categoryId: string;
};

export default function Home() {
  const [vibes, setVibes] = useState<Vibe[] | null>(null);
  const [ads, setAds] = useState<FeedAd[] | null>(null);
  const [board, setBoard] = useState<Post[] | null>(null);
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [now] = useState(() => Date.now()); // page-load time; the hero keeps its own ticking clock


  useEffect(() => {
    fetch("/api/meet/feed").then((r) => r.json()).then((d) => setBoard((d.feed ?? []).filter((p: Post) => p.text).slice(0, 2))).catch(() => setBoard([]));
    fetch("/api/meet/plans").then((r) => r.json()).then((d) => setPlans(d.plans ?? [])).catch(() => setPlans([]));
    fetch("/api/ads/feed").then((r) => r.json()).then((d) => setAds(d.ads ?? [])).catch(() => setAds([]));
  }, []);

  // Live rooms refresh while the screen is visible, so the counts tick as people come and go.
  useEffect(() => {
    const pull = () => fetch("/api/meet/vibes").then((r) => r.json()).then((d) => setVibes(d.vibes ?? [])).catch(() => setVibes((v) => v ?? []));
    pull();
    const t = setInterval(() => !document.hidden && pull(), 20000);
    return () => clearInterval(t);
  }, []);


  const open = (plans ?? []).filter((p) => +new Date(p.startAt) + p.durationMins * 6e4 > now);
  const mine = open.find((p) => p.imIn) ?? null;
  const joinable = open.find((p) => !p.imIn && p.spotsLeft > 0) ?? null;
  const hero = mine ?? joinable;
  const tonight = open.filter((p) => ["live", "soon", "today"].includes(whenLabel(p.startAt, p.durationMins).tone));
  const rail = open.filter((p) => !p.imIn && p.id !== hero?.id).slice(0, 8);
  const inRooms = (vibes ?? []).reduce((n, v) => n + v.live, 0);
  const roomGroups = groupRooms(vibes ?? []);

  async function join(p: Plan) {
    setPlans((cur) => cur?.map((x) => (x.id === p.id ? { ...x, imIn: true, going: x.going + 1, spotsLeft: Math.max(0, x.spotsLeft - 1) } : x)) ?? cur);
    const ok = await fetch(`/api/meet/plans/${p.id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "join" }) })
      .then((r) => r.ok)
      .catch(() => false);
    haptic(ok ? "success" : "warning");
    if (!ok) setPlans((cur) => cur?.map((x) => (x.id === p.id ? p : x)) ?? cur);
  }

  return (
    <div className="pt-2">
      {/* City pulse */}
      <div className="flex min-h-10 items-center justify-between gap-3 px-4">
        {vibes === null ? (
          <Skeleton className="h-4 w-40" />
        ) : (
          <div className="rise min-w-0">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
              {inRooms > 0 && <LiveDot />}
              <span className="truncate">
                {inRooms > 0 ? (
                  <>
                    <Tick n={inRooms} /> people in live rooms
                  </>
                ) : (
                  "Quiet right now"
                )}
              </span>
            </p>
            {plans !== null && (
              <p className="mt-0.5 truncate text-[12px] text-ink-soft">
                {tonight.length > 0 ? `${tonight.length} ${tonight.length === 1 ? "plan" : "plans"} tonight` : `${open.length}${open.length >= 20 ? "+" : ""} ${open.length === 1 ? "plan" : "plans"} coming up`}
              </p>
            )}
          </div>
        )}
        <LocationPill />
      </div>

      {/* Up next */}
      <div className="mt-3 px-4">
        {plans === null ? (
          <HeroSkeleton />
        ) : hero ? (
          <UpNext plan={hero} mine={hero === mine} onJoin={() => join(hero)} />
        ) : (
          <div className="rise rounded-[28px] bg-hero p-5 text-white">
            <p className="text-[13px] font-medium text-white/60">Nothing planned yet</p>
            <p className="mt-1 font-display text-[26px] font-semibold leading-tight">Start something tonight</p>
            <Link href="/meet/create" className="press mt-4 inline-flex h-11 items-center rounded-full bg-mint px-5 text-[14px] font-semibold text-white">
              Start a plan
            </Link>
          </div>
        )}
      </div>

      {/* Plans rail */}
      {plans === null ? (
        <RailSkeleton w="w-[78%]" h="aspect-[16/10]" round="rounded-[28px]" />
      ) : rail.length > 0 && (
        <section className="mt-8">
          <SectionHeader title={tonight.some((p) => !p.imIn) ? "Tonight near you" : "Coming up near you"} href="/meet/plans" />
          <div className="stagger no-bar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
            {rail.map((p) => (
              <PlanCard key={p.id} plan={p} />
            ))}
          </div>
        </section>
      )}

      {/* Live rooms rail */}
      {vibes === null ? (
        <RailSkeleton w="w-[44%]" h="h-[164px]" round="rounded-3xl" />
      ) : vibes.length > 0 && (
        <section className="mt-8">
          <SectionHeader title="Live now" href="/meet/nearby?tab=rooms" />
          <div className="stagger no-bar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
            {roomGroups.slice(0, 6).map((v, i) => (
              <RoomTile key={v.id} vibe={v} featured={i === 0} />
            ))}
          </div>
        </section>
      )}

      {/* A glimpse of the neighbourhood board; the full board lives under Nearby */}
      {board !== null && board.length > 0 && (
        <section className="mt-8 pb-2">
          <SectionHeader title="On the board" href="/meet/nearby?tab=board" />
          <div className="stagger space-y-2.5 px-4">
            {board.map((p) => (
              <Link key={p.id} href="/meet/nearby?tab=board" className="press flex items-start gap-3 rounded-3xl border border-line bg-surface p-3.5" style={{ boxShadow: "var(--shadow-card)" }}>
                <img src={p.author.photo} alt="" className="size-9 shrink-0 rounded-full object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] text-ink-faint">
                    <span className="font-semibold text-ink">{p.author.name.split(" ")[0]}</span> · {p.neighborhood} · {p.ago}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-[14px] leading-snug text-ink">{p.text}</span>
                </span>
                {p.commentCount > 0 && (
                  <span className="flex shrink-0 items-center gap-1 text-[12px] font-semibold text-ink-faint">
                    <MessageCircle size={14} /> <span className="tnum">{p.commentCount}</span>
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* One quiet sponsored block */}
      {ads !== null && ads.length > 0 && (
        <div className="rise mt-8 px-4">
          <AdCarousel ads={ads} />
        </div>
      )}


    </div>
  );
}

/* ---------- Home pieces ---------- */


/** Ticks once a second until `until`, paused while the tab is hidden. */
function useNow(until: number) {
  const [now, setNow] = useState(() => Date.now());
  const done = now >= until;
  useEffect(() => {
    if (done) return;
    let t: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      clearInterval(t);
      setNow(Date.now());
      t = setInterval(() => setNow(Date.now()), 1000);
    };
    const onVis = () => (document.hidden ? clearInterval(t) : start());
    t = setInterval(() => setNow(Date.now()), 1000);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [done]);
  return now;
}

/** Two digits, each rolling on its own, so only the digit that changes moves. */
function Digits({ v }: { v: number }) {
  const s = String(v).padStart(2, "0");
  return (
    <span className="inline-flex">
      {s.split("").map((d, i) => (
        <Tick key={s.length - i} n={+d} />
      ))}
    </span>
  );
}

function Countdown({ to }: { to: number }) {
  const now = useNow(to);
  const left = Math.max(0, to - now);
  const d = Math.floor(left / 864e5);
  const h = Math.floor((left % 864e5) / 36e5);
  const m = Math.floor((left % 36e5) / 6e4);
  const s = Math.floor((left % 6e4) / 1e3);
  const units: [number, string][] = d > 0 ? [[d, "d"], [h, "h"], [m, "m"], [s, "s"]] : [[h, "h"], [m, "m"], [s, "s"]];
  return (
    <p className="flex items-baseline gap-2" aria-label={`Starts in ${d ? `${d} days ` : ""}${h} hours ${m} minutes`}>
      {units.map(([n, u]) => (
        <span key={u} aria-hidden className="flex items-baseline gap-0.5">
          <span className="font-display text-[32px] font-medium leading-none tracking-tight">{u === "d" ? <Tick n={n} /> : <Digits v={n} />}</span>
          <span className="text-[12px] font-medium text-white/45">{u}</span>
        </span>
      ))}
    </p>
  );
}

/** Faces orbiting a centre count: who you are going with. */
function FaceRing({ faces, going }: { faces: string[]; going: number }) {
  const shown = faces.slice(0, 6);
  const R = 36;
  return (
    <div className="relative size-[96px] shrink-0" aria-label={`${going} going`}>
      <span className="absolute inset-[12px] rounded-full border border-white/10" />
      <span className="absolute inset-[30px] grid place-items-center rounded-full bg-white/[0.06] text-center">
        <span className="font-display text-[18px] font-semibold leading-none">
          <Tick n={going} />
        </span>
      </span>
      {shown.map((f, i) => {
        const a = (i / shown.length) * Math.PI * 2 - Math.PI / 2;
        return (
          <img
            key={f + i}
            src={f}
            alt=""
            className="pop-in absolute size-[30px] rounded-full object-cover ring-2 ring-hero"
            style={{ left: 48 + R * Math.cos(a) - 15, top: 48 + R * Math.sin(a) - 15, animationDelay: `${120 + i * 50}ms` }}
          />
        );
      })}
    </div>
  );
}

function UpNext({ plan, mine, onJoin }: { plan: Plan; mine: boolean; onJoin: () => void }) {
  const start = +new Date(plan.startAt);
  const now = useNow(start);
  const live = now >= start;
  const w = whenLabel(plan.startAt, plan.durationMins, new Date(now));
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([plan.venue, plan.neighborhood].filter(Boolean).join(", "))}`;
  return (
    <article className="rise relative isolate overflow-hidden rounded-[28px] bg-hero p-5 text-white" style={{ boxShadow: "var(--shadow-pop)" }}>
      {/* the plan's own photo, dimmed into the dusk of the block */}
      <img src={plan.cover} alt="" className="absolute inset-y-0 right-0 -z-10 h-full w-3/4 object-cover opacity-40" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-hero via-hero/90 to-hero/40" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-hero to-transparent" />

      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-white/60">{mine ? "Up next" : w.tone === "today" || w.tone === "soon" || live ? "Tonight near you" : "Coming up near you"}</p>
        {live ? (
          <WhenChip start={plan.startAt} durationMins={plan.durationMins} />
        ) : (
          <span className="text-[13px] font-semibold text-mint">
            {/* the countdown already says "in 2h", so name the clock time instead */}
            {w.tone === "soon" ? new Date(start).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).toLowerCase() : w.label}
          </span>
        )}
      </div>
      <Link href={`/meet/plans/${plan.id}`} className="mt-1.5 block">
        <h2 className="line-clamp-2 font-display text-[28px] font-semibold leading-[1.1]">{plan.title}</h2>
      </Link>
      <p className="mt-1.5 truncate text-[14px] text-white/65">{[plan.venue, plan.neighborhood].filter(Boolean).join(" · ")}</p>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          {live ? (
            <p className="whitespace-nowrap font-display text-[30px] font-medium leading-none">Happening now</p>
          ) : (
            <Countdown to={start} />
          )}
          <p className="mt-2.5 text-[13px] text-white/60">
            <span className="tnum font-semibold text-white">{plan.going}</span> going
            {plan.spotsLeft > 0 ? ` · ${plan.spotsLeft} ${plan.spotsLeft === 1 ? "spot" : "spots"} left` : " · full"}
          </p>
        </div>
        <FaceRing faces={plan.faces} going={plan.going} />
      </div>

      <div className="mt-5 flex gap-2.5">
        {mine ? (
          <Link href={`/meet/plans/${plan.id}`} className="press flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-mint text-[14px] font-semibold text-white">
            View plan <ArrowRight size={16} />
          </Link>
        ) : (
          <button onClick={onJoin} className="press flex h-11 flex-1 items-center justify-center rounded-full bg-mint text-[14px] font-semibold text-white">
            Join, {plan.spotsLeft} {plan.spotsLeft === 1 ? "spot" : "spots"} left
          </button>
        )}
        {mine ? (
          <a href={maps} target="_blank" rel="noopener noreferrer" className="press flex h-11 items-center gap-1.5 rounded-full bg-white/10 px-5 text-[14px] font-semibold text-white">
            <Navigation size={15} /> Directions
          </a>
        ) : (
          <Link href={`/meet/plans/${plan.id}`} className="press flex h-11 items-center rounded-full bg-white/10 px-5 text-[14px] font-semibold text-white">
            Details
          </Link>
        )}
      </div>
    </article>
  );
}

function HeroSkeleton() {
  return (
    <div role="status" aria-label="Loading your next plan" className="h-[300px] rounded-[28px] bg-hero p-5">
      <div className="h-3 w-16 rounded-full bg-white/10" />
      <div className="mt-4 h-7 w-3/4 rounded-full bg-white/10" />
      <div className="mt-3 h-3 w-1/2 rounded-full bg-white/10" />
      <div className="mt-5 flex items-center justify-between">
        <div className="h-9 w-48 rounded-xl bg-white/10" />
        <div className="size-[96px] rounded-full border border-white/10" />
      </div>
      <div className="mt-5 h-11 rounded-full bg-white/10" />
    </div>
  );
}

function PlanCard({ plan: p }: { plan: Plan }) {
  return (
    <Link href={`/meet/plans/${p.id}`} className="press group w-[78%] shrink-0 snap-start">
      <div className="relative aspect-[16/10] overflow-hidden rounded-[28px] bg-surface-2">
        <img src={p.cover.replace("w=1200", "w=800")} alt="" className="size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <WhenChip start={p.startAt} durationMins={p.durationMins} className="absolute left-3 top-3" />
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 text-[13px] font-semibold text-white">
          <Avatars photos={p.faces} total={p.going} size={26} ring="ring-black/30" />
          <span className="tnum">{p.going} going</span>
        </div>
      </div>
      <p className="mt-3 truncate px-1 font-display text-[20px] font-semibold leading-tight text-ink">{p.title}</p>
      <p className="mt-0.5 truncate px-1 text-[13px] text-ink-soft">
        {p.venue || p.neighborhood}
        {p.spotsLeft === 0 ? (
          " · Full"
        ) : p.spotsLeft <= 2 ? (
          <span className="font-semibold text-[#b45309]"> · {p.spotsLeft} {p.spotsLeft === 1 ? "spot" : "spots"} left</span>
        ) : (
          ` · ${p.spotsLeft} spots left`
        )}
      </p>
    </Link>
  );
}

function RoomTile({ vibe: v, featured }: { vibe: RoomGroup; featured: boolean }) {
  return (
    <Link
      href={`/vibe/${v.id}`}
      className={`press flex h-[164px] shrink-0 snap-start flex-col justify-between rounded-3xl bg-mint-soft p-4 ${featured ? "w-[64%]" : "w-[44%]"}`}
    >
      <span className="flex items-center gap-2 text-[13px] font-semibold text-mint-deep">
        <LiveDot className="bg-mint-deep" />
        <span>
          <Tick n={v.live} /> here
        </span>
      </span>
      <span className="min-w-0">
        <span className={`line-clamp-2 font-display font-semibold leading-tight text-ink ${featured ? "text-[22px]" : "text-[18px]"}`}>{v.title}</span>
        <span className="mt-1 block truncate text-[12px] text-ink-soft">
          {placesLabel(v.places)}
        </span>
      </span>
      {v.faces?.length ? <Avatars photos={v.faces} total={v.live} max={featured ? 4 : 3} size={featured ? 28 : 24} ring="ring-mint-soft" /> : <span />}
    </Link>
  );
}
