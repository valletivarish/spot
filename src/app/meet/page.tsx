"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { greeting } from "@/lib/cities";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { Navigation, ArrowRight } from "lucide-react";
import { PostCard, CommentsSheet } from "@/components/feed/PostCard";
import { StoriesRow } from "@/components/feed/Stories";
import { Composer } from "@/components/feed/Composer";
import type { Post, Story } from "@/components/feed/types";
import { CardSkeleton } from "@/components/Skeleton";
import { useProfile } from "./profile";
import { CityWindows } from "@/components/CityWindows";
import type { FeedAd } from "@/components/SponsoredCard";
import { AdCarousel } from "@/components/AdCarousel";
import { PlanPerk } from "@/components/PlanPerk";
import { FeedChoice, type FeedPref } from "@/components/feed/FeedChoice";
import { TableCard } from "@/components/TableCard";
import { AddaCard } from "@/components/Adda";
import { Skeleton } from "@/components/Skeleton";
import { Tick, Avatars, WhenChip, SectionHeader } from "@/components/ui";
import { whenLabel } from "@/lib/when";
import { haptic } from "@/lib/haptics";
import { RetryCard } from "@/components/RetryCard";
import { Oops, errorOf, useOops } from "./plans/oops";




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
  near: boolean; // inside your radius; plans you joined further away come back too
  categoryId: string;
};

export default function Home() {
  const [ads, setAds] = useState<FeedAd[] | null>(null);
  const [feed, setFeed] = useState<Post[] | null>(null);
  const [feedFailed, setFeedFailed] = useState(false);
  const [myId, setMyId] = useState("");
  const [next, setNext] = useState<string | null>(null);
  const [stories, setStories] = useState<Story[]>([]);
  const [pref, setPref] = useState<FeedPref>({ from: "everyone", fields: [] });
  const [composing, setComposing] = useState(false);
  const [commentsFor, setCommentsFor] = useState<Post | null>(null);
  const loadingMore = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [plansFailed, setPlansFailed] = useState(false);
  const [gone, setGone] = useState<"gone" | "failed" | null>(null); // a linked post that isn't in the feed
  const [msg, oops] = useOops();
  const [now] = useState(() => Date.now()); // page-load time; the hero keeps its own ticking clock


  const loadPlans = useCallback(() => {
    fetch("/api/meet/plans")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        setPlans(d.plans ?? []);
        setPlansFailed(false);
      })
      .catch(() => {
        setPlansFailed(true);
        setPlans((cur) => cur ?? []);
      });
  }, []);
  useEffect(() => {
    loadPlans();
    fetch("/api/ads/feed").then((r) => r.json()).then((d) => setAds(d.ads ?? [])).catch(() => setAds([]));
  }, [loadPlans]);

  const { profile } = useProfile();
  const me = useMemo(
    () => (profile?.photo ? { photo: profile.photo, name: profile.name ?? "", city: profile.city ?? "", state: profile.state ?? "", isPrivate: profile.privacy === "private" } : null),
    [profile],
  );

  const latest = useRef(0); // quick taps on the feed choice: only the last answer counts
  const loadFeed = useCallback((want?: FeedPref) => {
    const n = ++latest.current;
    fetch(`/api/meet/feed${want ? `?from=${want.from}&fields=${want.fields.join(",")}` : ""}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        if (n !== latest.current) return;
        if (d.pref) setPref(d.pref);
        setFeed(d.feed ?? []);
        setNext(d.next ?? null);
        setStories(d.stories ?? []);
        setMyId(d.me ?? "");
        setFeedFailed(false);
      })
      .catch(() => {
        setFeedFailed(true);
        setFeed((cur) => cur ?? []);
      });
  }, []);

  // a shared link or a notification lands on /meet?post=<id> (&c=1 opens its comments)
  const linked = useRef(false);
  useEffect(() => {
    if (!feed || linked.current) return;
    linked.current = true;
    const q = new URLSearchParams(location.search);
    const id = q.get("post");
    if (!id) return;
    const show = (p: Post) =>
      requestAnimationFrame(() => {
        document.getElementById(`post-${p.id}`)?.scrollIntoView({ block: "start" });
        if (q.get("c") === "1") setCommentsFor(p);
      });
    const inFeed = feed.find((x) => x.id === id);
    if (inFeed) {
      show(inFeed);
      return;
    }
    // not on the first page of the feed: fetch it and put it on top
    fetch(`/api/meet/posts/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        if (!d?.post) return setGone("gone");
        setFeed((cur) => [d.post as Post, ...(cur ?? []).filter((x) => x.id !== d.post.id)]);
        show(d.post as Post);
      })
      .catch((st) => setGone(st === 404 ? "gone" : "failed"));
  }, [feed]);
  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  // next page when the reader nears the end of the feed
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !next) return;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting || loadingMore.current) return;
        loadingMore.current = true;
        const d = await fetch(`/api/meet/feed?cursor=${encodeURIComponent(next)}`).then((r) => r.json()).catch(() => null);
        loadingMore.current = false;
        if (!d?.feed) return;
        setFeed((cur) => [...(cur ?? []), ...d.feed.filter((p: Post) => !cur?.some((x) => x.id === p.id))]);
        setNext(d.next ?? null);
      },
      { rootMargin: "800px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [next]);

  const patch = (id: string, f: (p: Post) => Post) => setFeed((cur) => cur?.map((x) => (x.id === id ? f(x) : x)) ?? cur);
  async function like(p: Post) {
    haptic(p.likedByMe ? "tick" : "tap", p.likedByMe ? null : "tap");
    const want = !p.likedByMe;
    patch(p.id, (x) => ({ ...x, likedByMe: want, likeCount: x.likeCount + (want ? 1 : -1) }));
    const ok = await fetch("/api/meet/like", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ postId: p.id, liked: want }) })
      .then((r) => r.ok)
      .catch(() => false);
    if (!ok) {
      patch(p.id, (x) => (x.likedByMe === want ? { ...x, likedByMe: !want, likeCount: x.likeCount + (want ? -1 : 1) } : x));
      oops("Couldn't save that like. Try again.");
    }
  }
  // delete a post or story: gone at once, back with a message if the server says no
  async function remove(p: { id: string }) {
    const at = feed?.findIndex((x) => x.id === p.id) ?? -1;
    const was = at >= 0 ? feed![at] : null;
    const storiesBefore = stories;
    const strip = (x: { id: string }) => x.id !== p.id;
    setFeed((cur) => cur?.filter(strip) ?? cur);
    setStories((cur) => cur.map((s) => ({ ...s, posts: s.posts.filter(strip) })).filter((s) => s.posts.length > 0));
    setCommentsFor((c) => (c?.id === p.id ? null : c));
    haptic("tick");
    const r = await fetch(`/api/meet/posts/${encodeURIComponent(p.id)}`, { method: "DELETE" }).catch(() => null);
    if (r?.ok || r?.status === 404) return;
    if (was) setFeed((cur) => (cur && !cur.some((x) => x.id === p.id) ? [...cur.slice(0, at), was, ...cur.slice(at)] : cur));
    setStories(storiesBefore);
    oops(r ? await errorOf(r, "Couldn't delete that. Try again.") : "Couldn't delete that. Try again.");
  }
  async function vote(p: Post, option: number) {
    if (!p.poll || p.poll.myVote !== null) return;
    haptic("tick");
    const r = await fetch("/api/meet/poll/vote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ postId: p.id, option }) })
      .then((x) => x.json())
      .catch(() => null);
    if (!r?.counts) oops(typeof r?.error === "string" && r.error.length < 80 ? r.error : "Couldn't save your vote. Try again.");
    if (r?.counts) patch(p.id, (x) => ({ ...x, poll: x.poll && { ...x.poll, counts: r.counts, total: r.total, myVote: r.myVote } }));
  }

  const open = (plans ?? []).filter((p) => +new Date(p.startAt) + p.durationMins * 6e4 > now);
  const mine = open.find((p) => p.imIn) ?? null;
  const tonight = open.filter((p) => ["live", "soon", "today"].includes(whenLabel(p.startAt, p.durationMins).tone));
  const rail = open.filter((p) => !p.imIn && p.spotsLeft > 0).slice(0, 8);
  const plansRail = rail.length > 0 && (
    <section className="mt-7">
      <SectionHeader title={tonight.some((p) => !p.imIn) ? "Or join something tonight" : "Or join a plan"} href="/meet/plans?tab=explore" />
      <div className="no-bar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
        {rail.map((p, i) => (
          <PlanCard key={p.id} plan={p} first={i === 0} />
        ))}
      </div>
    </section>
  );
  const sponsored = ads !== null && ads.length > 0 && (
    <div className="px-4">
      <AdCarousel ads={ads} />
    </div>
  );

  return (
    <div className="pt-2">
      <h1 className="sr-only">Home</h1>
      <Oops msg={msg} />
      {/* A hello in your city's own words, over its rooftops. A lit window is a plan near you */}
      {me ? <CityWindows hello={greeting(me.city, me.name, me.state)} plans={plans === null || plansFailed ? null : open.filter((p) => p.near).length} failed={plansFailed} /> : <Skeleton className="mx-4 h-[216px] w-auto! rounded-[28px]!" />}

      {/* What Spot is for, first: meet people this week. The Table, what you've said yes to, then plans to join. */}
      <TableCard />
      {plans === null && <Skeleton className="mx-4 mt-5 h-[300px] w-auto! rounded-[28px]!" />}
      {mine && (
        <div className="mt-5 px-4">
          <UpNext plan={mine} />
        </div>
      )}
      {plansRail}
      {plansFailed && <RetryCard title="Couldn't load plans" onRetry={() => { setPlansFailed(false); setPlans(null); loadPlans(); }} className="mx-4 mt-5" />}
      {plans !== null && !plansFailed && open.length === 0 && (
        <div className="mx-4 mt-5 rounded-[28px] bg-mint-soft p-5">
          <p className="font-display text-[21px] font-semibold leading-tight text-ink">No plans near you yet</p>
          <p className="mt-1 text-[14px] text-ink-soft">Start one. It takes a minute, and people nearby will see it.</p>
          <Link href="/meet/create" className="press mt-4 inline-flex h-11 items-center rounded-full bg-mint px-5 text-[14px] font-semibold text-white">Start a plan</Link>
        </div>
      )}

      <AddaCard />

      {/* Then the people around you: friends' stories and the feed */}
      <h2 className="mt-9 px-4 font-display text-[21px] font-semibold text-ink">What people are up to</h2>
      <div className="mt-3">
        <StoriesRow stories={stories} me={me} onCompose={() => setComposing(true)} onDelete={(id) => remove({ id })} />
      </div>
      <button
        onClick={() => {
          haptic("tap", "open");
          setComposing(true);
        }}
        className="press mx-4 mt-4 flex w-[calc(100%-2rem)] items-center gap-3 rounded-full border border-line bg-surface py-2 pl-2 pr-4 text-left"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        {me ? <img src={me.photo} alt="" className="size-9 rounded-full object-cover" /> : <span className="size-9 rounded-full bg-surface-2" />}
        <span className="flex-1 text-[14.5px] text-ink-soft">What does your day look like?</span>
      </button>

      {/* You decide what the feed is */}
      <div className="mt-5">
        <FeedChoice value={pref} onChange={(p) => { setPref(p); setFeed(null); setNext(null); loadFeed(p); }} />
      </div>

      {/* The feed, with one sponsored block between posts */}
      <div className="mt-5 space-y-8 pb-4">
        {feed === null ? (
          <div className="space-y-6 px-4" role="status" aria-label="Loading posts">
            <CardSkeleton media />
            <CardSkeleton />
          </div>
        ) : (
          <>
            {gone && (
              <p role="status" className="mx-4 rounded-2xl bg-surface-2 px-4 py-3 text-[14px] text-ink-soft">
                {gone === "gone" ? "This post is gone." : "Couldn't load that post. Open the link again to retry."}
              </p>
            )}
            {feedFailed && (
              <RetryCard title="Couldn't load the feed" onRetry={() => loadFeed()} />
            )}
            {feed.length === 0 && !feedFailed && (
              <div className="rise mx-4 rounded-3xl border border-dashed border-line-strong bg-surface px-6 py-10 text-center">
                <p className="font-display text-lg font-semibold text-ink">{pref.fields.length ? "Nothing from those fields yet" : pref.from === "everyone" ? "Nobody has shared their day yet" : pref.from === "friends" ? "Nothing from friends yet" : "Nothing from your people yet"}</p>
                <p className="mt-1 text-[13px] text-ink-soft">{pref.from === "everyone" && !pref.fields.length ? "Post your morning chai, your run, your dinner. People nearby will see it." : "Switch to Nearby to see everyone, or make friends and follow people."}</p>
              </div>
            )}
            {feed.map((p, i) => (
              <div key={p.id} className="space-y-8">
                <PostCard post={p} mine={p.author.id === myId} onDelete={remove} onLike={like} onComments={setCommentsFor} onVote={vote} />
                {i === 0 && <PlanPerk />}
                {i === 3 && sponsored}
              </div>
            ))}
            {/* short feeds still show what sits between posts */}
            {feed.length === 0 && <PlanPerk />}
            {feed.length <= 3 && sponsored}
            <div ref={sentinel} />
            {next && <div className="px-4"><CardSkeleton media /></div>}
            {!next && feed.length > 3 && <p className="pt-2 text-center text-[13px] text-ink-faint">You&apos;re all caught up. Share your day to add to it.</p>}
          </>
        )}
      </div>

      <AnimatePresence>
        {composing && (
          <Composer
            me={me}
            onClose={() => setComposing(false)}
            onPosted={() => {
              setComposing(false);
              loadFeed();
              scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {commentsFor && (
          <CommentsSheet
            post={commentsFor}
            mine={commentsFor.author.id === myId}
            onClose={() => setCommentsFor(null)}
            onAdded={(id) => patch(id, (x) => ({ ...x, commentCount: x.commentCount + 1 }))}
            onRemoved={(id) => patch(id, (x) => ({ ...x, commentCount: Math.max(0, x.commentCount - 1) }))}
          />
        )}
      </AnimatePresence>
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

function UpNext({ plan }: { plan: Plan }) {
  const start = +new Date(plan.startAt);
  const now = useNow(start);
  const live = now >= start;
  const w = whenLabel(plan.startAt, plan.durationMins, new Date(now));
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([plan.venue, plan.neighborhood].filter(Boolean).join(", "))}`;
  return (
    <article className="rise relative isolate overflow-hidden rounded-[28px] bg-hero p-5 text-white" style={{ boxShadow: "var(--shadow-pop)" }}>
      {/* the plan's own photo, dimmed into the dusk of the block */}
      <img src={plan.cover} alt="" fetchPriority="high" className="absolute inset-y-0 right-0 -z-10 h-full w-3/4 object-cover opacity-40" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-hero via-hero/90 to-hero/40" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-hero to-transparent" />

      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-white/60">You&apos;re going</p>
        {live ? (
          <WhenChip start={plan.startAt} durationMins={plan.durationMins} />
        ) : (
          <span className="text-[13px] font-semibold text-[#3ddc91]">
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
        <Link href={`/meet/plans/${plan.id}`} className="press flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-mint text-[14px] font-semibold text-white">
          View plan <ArrowRight size={16} />
        </Link>
        <a href={maps} target="_blank" rel="noopener noreferrer" className="press flex h-11 items-center gap-1.5 rounded-full bg-white/10 px-5 text-[14px] font-semibold text-white">
          <Navigation size={15} /> Directions
        </a>
      </div>
    </article>
  );
}


function PlanCard({ plan: p, first = false }: { plan: Plan; first?: boolean }) {
  return (
    <Link href={`/meet/plans/${p.id}`} className="press group w-[78%] shrink-0 snap-start">
      <div className="relative aspect-[16/10] overflow-hidden rounded-[28px] bg-surface-2">
        <img src={p.cover.replace("w=1200", "w=800")} alt="" {...(first ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} decoding="async" className="size-full object-cover" />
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
          <span className="font-semibold text-[#9a4506]"> · {p.spotsLeft} {p.spotsLeft === 1 ? "spot" : "spots"} left</span>
        ) : (
          ` · ${p.spotsLeft} spots left`
        )}
      </p>
    </Link>
  );
}
