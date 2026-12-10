"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Heart, MessageCircle, Radio, Sparkles, ChevronRight, Send, Camera, ImagePlus, X, BarChart2, MapPin, Plus } from "lucide-react";
import { LocationPill } from "@/components/LocationPill";
import type { FeedAd } from "@/components/SponsoredCard";
import { AdCarousel } from "@/components/AdCarousel";
import { fileToResizedDataUrl } from "@/lib/img";
import { LikeBurst } from "@/components/LikeBurst";
import { VenueInput } from "@/components/VenueInput";
import { Skeleton, CardSkeleton } from "@/components/Skeleton";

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
    <section className="mt-5" aria-hidden>
      <Skeleton className="mb-2 h-4 w-28" />
      <div className="-mx-4 flex gap-2.5 overflow-hidden px-4">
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
type Vibe = { id: string; title: string; topic: string; neighborhood: string; live: number };
type Person = { id: string; name: string; photo: string; sameArea: boolean };
type Recap = { id: string; caption: string; neighborhood: string; photo: string; likes: number; author: { name: string; photo: string } };

export default function Home() {
  const router = useRouter();
  const [feed, setFeed] = useState<Post[] | null>(null);
  const [vibes, setVibes] = useState<Vibe[] | null>(null);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [recaps, setRecaps] = useState<Recap[] | null>(null);
  const [ads, setAds] = useState<FeedAd[] | null>(null);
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
    fetch("/api/meet/vibes").then((r) => r.json()).then((d) => setVibes(d.vibes ?? [])).catch(() => setVibes([]));
    fetch("/api/meet/people").then((r) => r.json()).then((d) => setPeople(d.people ?? [])).catch(() => setPeople([]));
    fetch("/api/meet/recaps").then((r) => r.json()).then((d) => setRecaps(d.recaps ?? [])).catch(() => setRecaps([]));
    fetch("/api/ads/feed").then((r) => r.json()).then((d) => setAds(d.ads ?? [])).catch(() => setAds([]));
  }, [load]);

  async function like(p: Post) {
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
      await fetch("/api/meet/feed", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      load();
    } finally {
      setPosting(false);
    }
  }

  async function vote(p: Post, option: number) {
    if (!p.poll || p.poll.myVote !== null) return;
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

  return (
    <div className="px-4 pt-4">
      <div className="mb-3">
        <LocationPill />
      </div>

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

      {/* Priority ad carousel - auto-rotating, every advertiser gets a slot */}
      {ads === null ? (
        <Skeleton className="mt-3 h-[187px] w-full rounded-2xl" />
      ) : ads.length > 0 && (
        <div className="rise mt-3">
          <AdCarousel ads={ads} />
        </div>
      )}

      {/* Live vibes rail */}
      {vibes === null ? (
        <RailSkeleton w="w-44" h="h-[94px]" />
      ) : vibes.length > 0 && (
        <section className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 font-display text-base font-semibold text-ink">
              <Radio size={15} className="text-mint-deep" /> Live now
            </h2>
            <Link href="/meet/vibes" className="press flex items-center text-[12px] font-semibold text-mint-deep">
              All vibes <ChevronRight size={14} />
            </Link>
          </div>
          <div className="stagger no-bar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-2">
            {vibes.slice(0, 6).map((v) => (
              <Link
                key={v.id}
                href="/meet/vibes"
                className="press lift w-44 shrink-0 rounded-2xl border border-line bg-surface p-3"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-2 py-0.5 text-[10px] font-semibold text-mint-deep">
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint-deep opacity-75" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-mint-deep" />
                  </span>
                  <span className="tnum">{v.live}</span> live
                </span>
                <p className="mt-2 truncate font-display text-[15px] font-semibold text-ink">{v.title}</p>
                <p className="mt-0.5 truncate text-[12px] text-ink-soft">{v.topic}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* People rail */}
      {people === null ? (
        <RailSkeleton w="w-16" h="h-16" round="rounded-full" />
      ) : people.length > 0 && (
        <section className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink">People to meet</h2>
            <Link href="/meet/people" className="press flex items-center text-[12px] font-semibold text-mint-deep">
              See all <ChevronRight size={14} />
            </Link>
          </div>
          <div className="stagger no-bar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {people.slice(0, 10).map((p) => (
              <Link key={p.id} href="/meet/people" className="press lift group w-16 shrink-0 text-center">
                <span className={`block rounded-full p-0.5 ${p.sameArea ? "bg-mint" : "bg-line"}`}>
                  <img src={p.photo} alt={p.name} className="size-[60px] rounded-full border-2 border-surface object-cover" />
                </span>
                <p className="mt-1 truncate text-[11px] font-medium text-ink-soft">{p.name.split(" ")[0]}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Moments (recaps) */}
      {recaps === null ? (
        <RailSkeleton w="w-40" h="h-[196px]" />
      ) : recaps.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 flex items-center gap-1.5 font-display text-base font-semibold text-ink">
            <Camera size={15} className="text-mint-deep" /> Moments
          </h2>
          <div className="stagger no-bar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-2">
            {recaps.map((r) => (
              <div key={r.id} className="w-40 shrink-0 overflow-hidden rounded-2xl border border-line bg-surface" style={{ boxShadow: "var(--shadow-card)" }}>
                <div className="relative h-40">
                  <img src={r.photo} alt="" className="h-full w-full object-cover" />
                  <div className="photo-scrim absolute inset-0" />
                  <p className="absolute inset-x-0 bottom-0 line-clamp-2 p-2.5 text-[12px] font-semibold text-white">{r.caption}</p>
                </div>
                <div className="flex items-center gap-1.5 p-2">
                  <img src={r.author.photo} alt="" className="size-5 rounded-full object-cover" />
                  <span className="truncate text-[11px] text-ink-soft">{r.author.name}</span>
                  <span className="ml-auto flex items-center gap-0.5 text-[11px] text-ink-faint"><Heart size={11} /> <span className="tnum">{r.likes}</span></span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Feed */}
      <section className="mt-5">
        <h2 className="mb-2 font-display text-base font-semibold text-ink">Your neighborhood</h2>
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
                className="rounded-3xl border border-line bg-surface p-4"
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
                {p.image && <img src={p.image} alt="" className="mt-2.5 w-full rounded-2xl object-cover" />}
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
  );
}
