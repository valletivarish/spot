"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Heart, MessageCircle, Loader2, Radio, ChevronRight, Send, Camera, ImagePlus, X } from "lucide-react";
import { LocationPill } from "@/components/LocationPill";
import type { FeedAd } from "@/components/SponsoredCard";
import { AdCarousel } from "@/components/AdCarousel";
import { fileToResizedDataUrl } from "@/lib/img";

type Post = {
  id: string;
  text: string;
  image?: string | null;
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
  const [posting, setPosting] = useState(false);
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
    setFeed((cur) =>
      cur?.map((x) => (x.id === p.id ? { ...x, likedByMe: !x.likedByMe, likeCount: x.likeCount + (x.likedByMe ? -1 : 1) } : x)) ?? cur
    );
    await fetch("/api/meet/like", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ postId: p.id }) }).catch(() => {});
  }

  async function post() {
    const text = draft.trim();
    if (!text && !draftImage) return;
    setPosting(true);
    const image = draftImage;
    setDraft("");
    setDraftImage("");
    try {
      await fetch("/api/meet/feed", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, image }) });
      load();
    } finally {
      setPosting(false);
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
          placeholder="What is happening near you?"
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
        <input ref={fileRef} type="file" accept="image/*" onChange={pickImage} className="hidden" />
        <div className="mt-1 flex items-center justify-between">
          <button onClick={() => fileRef.current?.click()} className="press grid size-9 place-items-center rounded-full text-mint-deep" aria-label="Add photo">
            <ImagePlus size={20} />
          </button>
          <button
            onClick={post}
            disabled={posting || (!draft.trim() && !draftImage)}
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
                {p.text && <p className="mt-2.5 text-[15px] leading-relaxed text-ink">{p.text}</p>}
                {p.image && <img src={p.image} alt="" className="mt-2.5 w-full rounded-2xl object-cover" />}
                <div className="mt-3 flex items-center gap-5 text-ink-faint">
                  <button onClick={() => like(p)} className="press flex items-center gap-1.5 text-[13px] font-semibold">
                    <Heart size={17} className={p.likedByMe ? "text-rose" : ""} fill={p.likedByMe ? "currentColor" : "none"} />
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
