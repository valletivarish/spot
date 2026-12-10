"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Heart, MessageCircle, Sparkles, Send, ImagePlus, X, BarChart2, MapPin, Plus, Navigation, ArrowRight } from "lucide-react";
import { LocationPill } from "@/components/LocationPill";
import type { FeedAd } from "@/components/SponsoredCard";
import { AdCarousel } from "@/components/AdCarousel";
import { fileToResizedDataUrl } from "@/lib/img";
import { LikeBurst } from "@/components/LikeBurst";
import { VenueInput } from "@/components/VenueInput";
import { Skeleton, CardSkeleton } from "@/components/Skeleton";
import { Tick, LiveDot, Avatars, WhenChip, SectionHeader } from "@/components/ui";
import { whenLabel } from "@/lib/when";
import { haptic } from "@/lib/haptics";

const EASE = [0.16, 1, 0.3, 1] as const;
// small enter/exit used for composer panels and other things that come and go
const reveal = { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4, transition: { duration: 0.12 } }, transition: { duration: 0.22, ease: EASE } };

// A count that ticks: the old number slides out, the new one slides in from the direction of change.
function Ticker({ value, className = "" }: { value: number; className?: string }) {
  const reduce = useReducedMotion();
  // previous value kept in state (React's "adjust state during render" pattern) to know the direction
  const [last, setLast] = useState({ value, dir: 1 });
  if (last.value !== value) setLast({ value, dir: value > last.value ? 1 : -1 });
  const dir = last.dir;
  const d = reduce ? 0 : 8 * dir;
  return (
    <span className={`tnum relative inline-flex overflow-hidden ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: d, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -d, opacity: 0 }}
          transition={{ duration: 0.2, ease: EASE }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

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

type Poll = { options: string[]; counts: number[]; total: number; myVote: number | null };
type Post = {
  id: string;
  text: string;
  image?: string | null;
  poll?: Poll | null;
  venue?: string | null;
  neighborhood: string;
  author: { id: string; name: string; photo: string };
  likeCount: number;
  likedByMe: boolean;
  commentCount: number;
  ago: string;
};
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
type Person = { id: string; name: string; photo: string; neighborhood: string; sameArea: boolean; shared: string[] };
type Recap = { id: string; caption: string; neighborhood: string; photo: string; likes: number; author: { name: string; photo: string } };

export default function Home() {
  const [feed, setFeed] = useState<Post[] | null>(null);
  const [vibes, setVibes] = useState<Vibe[] | null>(null);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [recaps, setRecaps] = useState<Recap[] | null>(null);
  const [ads, setAds] = useState<FeedAd[] | null>(null);
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [now] = useState(() => Date.now()); // page-load time; the hero keeps its own ticking clock
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState("");
  const [draftImage, setDraftImage] = useState("");
  const [mode, setMode] = useState<"none" | "poll" | "checkin">("none");
  const [pollOpts, setPollOpts] = useState<string[]>(["", ""]);
  const [venue, setVenue] = useState("");
  const [posting, setPosting] = useState(false);
  const [burst, setBurst] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function pickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) {
      try {
        setDraftImage(await fileToResizedDataUrl(f));
      } catch {}
    }
    e.target.value = "";
  }

  const load = useCallback(() => {
    fetch("/api/meet/feed").then((r) => r.json()).then((d) => setFeed(d.feed ?? [])).catch(() => setFeed([]));
  }, []);

  useEffect(() => {
    load();
    fetch("/api/meet/plans").then((r) => r.json()).then((d) => setPlans(d.plans ?? [])).catch(() => setPlans([]));
    fetch("/api/meet/people").then((r) => r.json()).then((d) => setPeople(d.people ?? [])).catch(() => setPeople([]));
    fetch("/api/meet/recaps").then((r) => r.json()).then((d) => setRecaps(d.recaps ?? [])).catch(() => setRecaps([]));
    fetch("/api/ads/feed").then((r) => r.json()).then((d) => setAds(d.ads ?? [])).catch(() => setAds([]));
  }, [load]);

  // Live rooms refresh while the screen is visible, so the counts tick as people come and go.
  useEffect(() => {
    const pull = () => fetch("/api/meet/vibes").then((r) => r.json()).then((d) => setVibes(d.vibes ?? [])).catch(() => setVibes((v) => v ?? []));
    pull();
    const t = setInterval(() => !document.hidden && pull(), 20000);
    return () => clearInterval(t);
  }, []);

  async function like(p: Post) {
    haptic(p.likedByMe ? "tick" : "tap");
    if (!p.likedByMe) {
      setBurst(p.id);
      setTimeout(() => setBurst((b) => (b === p.id ? null : b)), 600);
    }
    setFeed((cur) =>
      cur?.map((x) => (x.id === p.id ? { ...x, likedByMe: !x.likedByMe, likeCount: x.likeCount + (x.likedByMe ? -1 : 1) } : x)) ?? cur
    );
    await fetch("/api/meet/like", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ postId: p.id }) }).catch(() => {});
  }

  const cleanOpts = pollOpts.map((o) => o.trim()).filter(Boolean);
  const canPost = !!draft.trim() || !!draftImage || (mode === "poll" && cleanOpts.length >= 2) || (mode === "checkin" && !!venue.trim());

  async function post() {
    if (!canPost) return;
    setPosting(true);
    const text = draft.trim();
    const image = draftImage;
    const body = {
      text,
      image,
      poll: mode === "poll" && cleanOpts.length >= 2 ? cleanOpts : undefined,
      venue: mode === "checkin" ? venue.trim() : undefined,
    };
    setDraft("");
    setDraftImage("");
    setPollOpts(["", ""]);
    setVenue("");
    setMode("none");
    try {
      const r = await fetch("/api/meet/feed", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
      haptic(r?.ok ? "success" : "warning");
      load();
    } finally {
      setPosting(false);
    }
  }

  async function vote(p: Post, option: number) {
    if (!p.poll || p.poll.myVote !== null) return;
    haptic("tick");
    const r = await fetch("/api/meet/poll/vote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ postId: p.id, option }),
    })
      .then((x) => x.json())
      .catch(() => null);
    if (r?.counts) {
      setFeed((cur) => cur?.map((x) => (x.id === p.id && x.poll ? { ...x, poll: { ...x.poll, counts: r.counts, total: r.total, myVote: r.myVote } } : x)) ?? cur);
    }
  }

  const open = (plans ?? []).filter((p) => +new Date(p.startAt) + p.durationMins * 6e4 > now);
  const mine = open.find((p) => p.imIn) ?? null;
  const joinable = open.find((p) => !p.imIn && p.spotsLeft > 0) ?? null;
  const hero = mine ?? joinable;
  const tonight = open.filter((p) => ["live", "soon", "today"].includes(whenLabel(p.startAt, p.durationMins).tone));
  const rail = open.filter((p) => !p.imIn && p.id !== hero?.id).slice(0, 8);
  const inRooms = (vibes ?? []).reduce((n, v) => n + v.live, 0);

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
                    <Tick n={inRooms} /> people in {vibes.length} live {vibes.length === 1 ? "room" : "rooms"}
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
            {vibes.slice(0, 6).map((v, i) => (
              <RoomTile key={v.id} vibe={v} featured={i === 0} />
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

      {/* Recaps */}
      {recaps === null ? (
        <RailSkeleton w="w-[34%]" h="aspect-[4/5]" round="rounded-3xl" />
      ) : recaps.length > 0 && (
        <section className="mt-8">
          <SectionHeader title="Recaps" />
          <div className="stagger no-bar flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1">
            {recaps.map((r) => (
              <figure key={r.id} className="relative aspect-[4/5] w-[34%] shrink-0 snap-start overflow-hidden rounded-3xl bg-surface-2">
                <img src={r.photo} alt="" className="size-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
                <img src={r.author.photo} alt="" className="absolute left-2.5 top-2.5 size-7 rounded-full object-cover ring-2 ring-white/80" />
                <figcaption className="absolute inset-x-0 bottom-0 p-3">
                  <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-white">{r.caption}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/70">
                    <span className="truncate">{r.neighborhood || r.author.name}</span>
                    <Heart size={11} className="ml-auto shrink-0" /> <span className="tnum">{r.likes}</span>
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* People to meet */}
      {people === null ? (
        <RailSkeleton w="w-[40%]" h="aspect-[3/4]" round="rounded-3xl" />
      ) : people.length > 0 && (
        <section className="mt-8">
          <SectionHeader title="People to meet" href="/meet/nearby?tab=people" />
          <div className="stagger no-bar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
            {people.slice(0, 10).map((p) => (
              <Link key={p.id} href="/meet/nearby?tab=people" className="press relative aspect-[3/4] w-[40%] shrink-0 snap-start overflow-hidden rounded-3xl bg-surface-2">
                <img src={p.photo} alt="" className="size-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/0 to-transparent" />
                {p.shared[0] && (
                  <span className="absolute left-2.5 top-2.5 max-w-[calc(100%-20px)] truncate rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                    {p.shared[0]}
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-3">
                  <p className="truncate font-display text-[18px] font-semibold leading-tight text-white">{p.name.split(" ")[0]}</p>
                  <p className="truncate text-[12px] text-white/75">{p.neighborhood}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 px-4">
      {/* Composer */}
      <div className="rounded-3xl border border-line bg-surface p-3" style={{ boxShadow: "var(--shadow-card)" }}>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={2}
          maxLength={600}
          placeholder={mode === "poll" ? "Ask a question..." : mode === "checkin" ? "Say something about this spot..." : "What is happening near you?"}
          className="w-full resize-none border-0 bg-transparent px-1 pt-1 text-[15px] text-ink outline-none ring-0 focus:outline-none focus:ring-0 placeholder:text-ink-faint"
        />
        <AnimatePresence initial={false}>
        {draftImage && (
          <motion.div key="img" {...reveal} className="relative mt-1 overflow-hidden rounded-2xl">
            <img src={draftImage} alt="" className="max-h-60 w-full object-cover" />
            <button onClick={() => setDraftImage("")} className="press absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-bg/70 text-white backdrop-blur" aria-label="Remove photo">
              <X size={15} />
            </button>
          </motion.div>
        )}
        {mode === "poll" && (
          <motion.div key="poll" {...reveal} className="mt-2 space-y-2">
            {pollOpts.map((o, i) => (
              <motion.input
                key={i}
                initial={i > 1 ? { opacity: 0, y: -4 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE }}
                value={o}
                onChange={(e) => setPollOpts((cur) => cur.map((x, j) => (j === i ? e.target.value.slice(0, 60) : x)))}
                placeholder={`Option ${i + 1}`}
                className="w-full rounded-xl border border-line-strong bg-surface-2 px-3 py-2 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-mint"
              />
            ))}
            {pollOpts.length < 4 && (
              <button onClick={() => setPollOpts((cur) => [...cur, ""])} className="press flex items-center gap-1 text-[12px] font-semibold text-mint-deep">
                <Plus size={13} /> Add option
              </button>
            )}
          </motion.div>
        )}
        {mode === "checkin" && (
          <motion.div key="checkin" {...reveal} className="mt-2">
            <VenueInput value={venue} onChange={setVenue} placeholder="Where are you? (venue or spot)" />
          </motion.div>
        )}
        </AnimatePresence>
        <input ref={fileRef} type="file" accept="image/*" onChange={pickImage} className="hidden" />
        <div className="mt-1 flex items-center justify-between">
          <div className="flex items-center gap-0.5">
            <button onClick={() => fileRef.current?.click()} className="press grid size-9 place-items-center rounded-full text-mint-deep" aria-label="Add photo">
              <ImagePlus size={20} />
            </button>
            <button
              onClick={() => setMode((m) => (m === "poll" ? "none" : "poll"))}
              className={`press grid size-9 place-items-center rounded-full transition-colors ${mode === "poll" ? "bg-mint-soft text-mint-deep" : "text-ink-faint"}`}
              aria-label="Add poll"
            >
              <BarChart2 size={19} />
            </button>
            <button
              onClick={() => setMode((m) => (m === "checkin" ? "none" : "checkin"))}
              className={`press grid size-9 place-items-center rounded-full transition-colors ${mode === "checkin" ? "bg-mint-soft text-mint-deep" : "text-ink-faint"}`}
              aria-label="Check in"
            >
              <MapPin size={19} />
            </button>
          </div>
          <button
            onClick={post}
            disabled={posting || !canPost}
            className="press inline-flex items-center gap-1.5 rounded-full bg-mint px-4 py-2 text-[13px] font-semibold text-white transition-[opacity,box-shadow] duration-200 disabled:opacity-40"
            style={canPost && !posting ? { boxShadow: "var(--shadow-mint)" } : undefined}
          >
            <motion.span animate={posting && !reduce ? { x: [0, 14], y: [0, -10], opacity: [1, 0] } : { x: 0, y: 0, opacity: 1 }} transition={{ duration: 0.35, ease: EASE }} className="inline-flex">
              <Send size={14} />
            </motion.span>
            Post
          </button>
        </div>
      </div>

      {/* Feed */}
      <section className="mt-8">
        <h2 className="mb-3 font-display text-[22px] font-semibold leading-none text-ink">Your neighbourhood</h2>
        {feed === null ? (
          <div role="status" aria-label="Loading posts" className="space-y-3">
            <CardSkeleton />
            <CardSkeleton media />
            <CardSkeleton />
          </div>
        ) : feed.length === 0 ? (
          <div className="rise rounded-3xl border border-dashed border-line-strong bg-surface px-6 py-10 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
              <Sparkles size={24} />
            </div>
            <p className="mt-4 font-display text-lg font-semibold text-ink">It is quiet around here</p>
            <p className="mt-1 text-[13px] text-ink-soft">Be the first to say hi to your neighborhood.</p>
          </div>
        ) : (
          <div className="stagger space-y-3">
            {feed.map((p) => (
              <article
                key={p.id}
                className="overflow-hidden rounded-3xl border border-line bg-surface p-4"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <div className="flex items-center gap-2.5">
                  <img src={p.author.photo} alt="" className="size-9 rounded-full object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-ink">{p.author.name}</p>
                    <p className="truncate text-[11px] text-ink-faint">
                      {p.neighborhood}
                      {p.neighborhood ? " · " : ""}
                      {p.ago}
                    </p>
                  </div>
                </div>
                {p.venue && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.venue} ${p.neighborhood}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-2.5 py-1 text-[12px] font-semibold text-mint-deep"
                  >
                    <MapPin size={12} /> {p.venue}
                  </a>
                )}
                {p.text && <p className="mt-2.5 text-[15px] leading-relaxed text-ink">{p.text}</p>}
                {p.image && <img src={p.image} alt="" className="-mx-4 mt-3 w-[calc(100%+2rem)] max-w-none object-cover" />}
                {p.poll && (() => {
                  const poll = p.poll;
                  const voted = poll.myVote !== null;
                  return (
                    <div className="mt-3 space-y-1.5">
                      {poll.options.map((opt, i) => {
                        const pct = poll.total ? Math.round((poll.counts[i] / poll.total) * 100) : 0;
                        const mine = poll.myVote === i;
                        return (
                          <button
                            key={i}
                            onClick={() => vote(p, i)}
                            disabled={voted}
                            className="press relative block w-full overflow-hidden rounded-xl border border-line-strong px-3 py-2 text-left disabled:cursor-default"
                          >
                            {voted && (
                              <motion.span
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: pct / 100 }}
                                transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}
                                className={`absolute inset-0 origin-left ${mine ? "bg-mint-soft" : "bg-surface-2"}`}
                              />
                            )}
                            <span className="relative flex items-center justify-between gap-2">
                              <span className={`text-[13px] font-semibold ${mine ? "text-mint-deep" : "text-ink"}`}>{opt}</span>
                              {voted && (
                                <motion.span initial={{ opacity: 0, x: 4 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2, delay: 0.15 + i * 0.05, ease: EASE }} className="tnum shrink-0 text-[12px] font-semibold text-ink-soft">
                                  {pct}%
                                </motion.span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                      <p className="flex items-center gap-1 pt-0.5 text-[11px] text-ink-faint"><Ticker value={poll.total} /> {poll.total === 1 ? "vote" : "votes"}</p>
                    </div>
                  );
                })()}
                <div className="mt-3 flex items-center gap-5 text-ink-faint">
                  <button onClick={() => like(p)} aria-pressed={p.likedByMe} aria-label={p.likedByMe ? "Unlike" : "Like"} className="press -my-1 -ml-1 flex items-center gap-1.5 rounded-full px-1 py-1 text-[13px] font-semibold">
                    <span className="relative grid place-items-center">
                      {burst === p.id && <LikeBurst color="var(--rose)" />}
                      <motion.span animate={burst === p.id && !reduce ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.45, ease: EASE }}>
                        <Heart size={17} className={`transition-colors duration-200 ${p.likedByMe ? "text-rose" : ""}`} fill={p.likedByMe ? "currentColor" : "none"} />
                      </motion.span>
                    </span>
                    <Ticker value={p.likeCount} className={`transition-colors duration-200 ${p.likedByMe ? "text-rose" : ""}`} />
                  </button>
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                    <MessageCircle size={17} /> <span className="tnum">{p.commentCount}</span>
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      </div>
    </div>
  );
}

/* ---------- Home pieces ---------- */

const pretty = (s: string) => (s.includes("-") ? s.replace(/-/g, " ").replace(/^\w/, (m) => m.toUpperCase()) : s);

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

function RoomTile({ vibe: v, featured }: { vibe: Vibe; featured: boolean }) {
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
          {pretty(v.topic)} · {v.neighborhood}
        </span>
      </span>
      {v.faces?.length ? <Avatars photos={v.faces} total={v.live} max={featured ? 4 : 3} size={featured ? 28 : 24} ring="ring-mint-soft" /> : <span />}
    </Link>
  );
}
