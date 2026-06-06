"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Heart, MessageCircle, Loader2, Radio, ChevronRight, Send, Camera, ImagePlus, X, BarChart2, MapPin, Plus } from "lucide-react";
import { LocationPill } from "@/components/LocationPill";
import type { FeedAd } from "@/components/SponsoredCard";
import { AdCarousel } from "@/components/AdCarousel";
import { fileToResizedDataUrl } from "@/lib/img";
import { LikeBurst } from "@/components/LikeBurst";
import { VenueInput } from "@/components/VenueInput";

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
  const [vibes, setVibes] = useState<Vibe[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [recaps, setRecaps] = useState<Recap[]>([]);
  const [ads, setAds] = useState<FeedAd[]>([]);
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
    fetch("/api/meet/vibes").then((r) => r.json()).then((d) => setVibes(d.vibes ?? [])).catch(() => {});
    fetch("/api/meet/people").then((r) => r.json()).then((d) => setPeople(d.people ?? [])).catch(() => {});
    fetch("/api/meet/recaps").then((r) => r.json()).then((d) => setRecaps(d.recaps ?? [])).catch(() => {});
    fetch("/api/ads/feed").then((r) => r.json()).then((d) => setAds(d.ads ?? [])).catch(() => {});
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
        {draftImage && (
          <div className="relative mt-1 overflow-hidden rounded-2xl">
            <img src={draftImage} alt="" className="max-h-60 w-full object-cover" />
            <button onClick={() => setDraftImage("")} className="press absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-bg/70 text-white backdrop-blur" aria-label="Remove photo">
              <X size={15} />
            </button>
          </div>
        )}
        {mode === "poll" && (
          <div className="mt-2 space-y-2">
            {pollOpts.map((o, i) => (
              <input
                key={i}
                value={o}
                onChange={(e) => setPollOpts((cur) => cur.map((x, j) => (j === i ? e.target.value.slice(0, 60) : x)))}
                placeholder={`Option ${i + 1}`}
                className="w-full rounded-xl border border-line-strong bg-surface-2 px-3 py-2 text-[14px] text-ink outline-none placeholder:text-ink-faint"
              />
            ))}
            {pollOpts.length < 4 && (
              <button onClick={() => setPollOpts((cur) => [...cur, ""])} className="press flex items-center gap-1 text-[12px] font-bold text-mint-deep">
                <Plus size={13} /> Add option
              </button>
            )}
          </div>
        )}
        {mode === "checkin" && (
          <div className="mt-2">
            <VenueInput value={venue} onChange={setVenue} placeholder="Where are you? (venue or spot)" />
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" onChange={pickImage} className="hidden" />
        <div className="mt-1 flex items-center justify-between">
          <div className="flex items-center gap-0.5">
            <button onClick={() => fileRef.current?.click()} className="press grid size-9 place-items-center rounded-full text-mint-deep" aria-label="Add photo">
              <ImagePlus size={20} />
            </button>
            <button
              onClick={() => setMode((m) => (m === "poll" ? "none" : "poll"))}
              className={`press grid size-9 place-items-center rounded-full ${mode === "poll" ? "bg-mint-soft text-mint-deep" : "text-ink-faint"}`}
              aria-label="Add poll"
            >
              <BarChart2 size={19} />
            </button>
            <button
              onClick={() => setMode((m) => (m === "checkin" ? "none" : "checkin"))}
              className={`press grid size-9 place-items-center rounded-full ${mode === "checkin" ? "bg-mint-soft text-mint-deep" : "text-ink-faint"}`}
              aria-label="Check in"
            >
              <MapPin size={19} />
            </button>
          </div>
          <button
            onClick={post}
            disabled={posting || !canPost}
            className="press inline-flex items-center gap-1.5 rounded-full bg-mint px-4 py-2 text-[13px] font-bold text-white disabled:opacity-40"
          >
            <Send size={14} /> Post
          </button>
        </div>
      </div>

      {/* Priority ad carousel - auto-rotating, every advertiser gets a slot */}
      {ads.length > 0 && (
        <div className="mt-3">
          <AdCarousel ads={ads} />
        </div>
      )}

      {/* Live vibes rail */}
      {vibes.length > 0 && (
        <section className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 font-display text-base font-semibold text-ink">
              <Radio size={15} className="text-mint-deep" /> Live now
            </h2>
            <Link href="/meet/vibes" className="flex items-center text-[12px] font-semibold text-mint-deep">
              All vibes <ChevronRight size={14} />
            </Link>
          </div>
          <div className="no-bar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1">
            {vibes.slice(0, 6).map((v) => (
              <Link
                key={v.id}
                href="/meet/vibes"
                className="press w-44 shrink-0 rounded-2xl border border-line bg-surface p-3"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-2 py-0.5 text-[10px] font-bold text-mint-deep">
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
      {people.length > 0 && (
        <section className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink">People to meet</h2>
            <Link href="/meet/people" className="flex items-center text-[12px] font-semibold text-mint-deep">
              See all <ChevronRight size={14} />
            </Link>
          </div>
          <div className="no-bar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {people.slice(0, 10).map((p) => (
              <Link key={p.id} href="/meet/people" className="press w-16 shrink-0 text-center">
                <img src={p.photo} alt={p.name} className="size-16 rounded-full border border-line object-cover" />
                <p className="mt-1 truncate text-[11px] font-medium text-ink-soft">{p.name.split(" ")[0]}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Moments (recaps) */}
      {recaps.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 flex items-center gap-1.5 font-display text-base font-semibold text-ink">
            <Camera size={15} className="text-mint-deep" /> Moments
          </h2>
          <div className="no-bar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1">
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
                  <span className="ml-auto flex items-center gap-0.5 text-[11px] text-ink-faint"><Heart size={11} /> {r.likes}</span>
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
          <div className="grid place-items-center py-10">
            <Loader2 className="animate-spin text-mint" />
          </div>
        ) : (
          <div className="space-y-3">
            {feed.map((p, idx) => (
              <motion.article
                key={p.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: Math.min(idx * 0.04, 0.3), ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl border border-line bg-surface p-4"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <div className="flex items-center gap-2.5">
                  <img src={p.author.photo} alt="" className="size-9 rounded-full object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-bold text-ink">{p.author.name}</p>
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
                    className="press mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-2.5 py-1 text-[12px] font-bold text-mint-deep"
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
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                                className={`absolute inset-y-0 left-0 ${mine ? "bg-mint-soft" : "bg-surface-2"}`}
                              />
                            )}
                            <span className="relative flex items-center justify-between gap-2">
                              <span className={`text-[13px] font-semibold ${mine ? "text-mint-deep" : "text-ink"}`}>{opt}</span>
                              {voted && <span className="tnum shrink-0 text-[12px] font-bold text-ink-soft">{pct}%</span>}
                            </span>
                          </button>
                        );
                      })}
                      <p className="pt-0.5 text-[11px] text-ink-faint">{poll.total} {poll.total === 1 ? "vote" : "votes"}</p>
                    </div>
                  );
                })()}
                <div className="mt-3 flex items-center gap-5 text-ink-faint">
                  <button onClick={() => like(p)} className="press flex items-center gap-1.5 text-[13px] font-semibold">
                    <span className="relative grid place-items-center">
                      {burst === p.id && <LikeBurst color="var(--rose)" />}
                      <motion.span animate={burst === p.id ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
                        <Heart size={17} className={p.likedByMe ? "text-rose" : ""} fill={p.likedByMe ? "currentColor" : "none"} />
                      </motion.span>
                    </span>
                    <span className={`tnum ${p.likedByMe ? "text-rose" : ""}`}>{p.likeCount}</span>
                  </button>
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                    <MessageCircle size={17} /> <span className="tnum">{p.commentCount}</span>
                  </span>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
