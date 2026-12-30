"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronRight } from "lucide-react";
import { QuestionCard, createHref, useAdda, type AddaData } from "@/components/Adda";
import { CommentsSheet, PostCard } from "@/components/feed/PostCard";
import { TalkComposer } from "@/components/feed/TalkComposer";
import type { Post } from "@/components/feed/types";
import { RetryCard } from "@/components/RetryCard";
import { CardSkeleton } from "@/components/Skeleton";
import { LiveDot } from "@/components/ui";
import { TALKS, type TalkId } from "@/lib/adda";
import { cinemaOf } from "@/lib/films";
import { haptic } from "@/lib/haptics";
import { useProfile } from "../profile";
import { Oops, errorOf, useOops } from "../plans/oops";

export default function AddaPage() {
  const { data, err, busy, answer, load } = useAdda(true);
  return (
    <div className="pb-6 pt-3">
      <header className="px-4">
        <h1 className="font-display text-[34px] font-semibold leading-none text-ink">Adda</h1>
        <p className="mt-2 text-[14.5px] text-ink-soft">Films, cricket and a good argument. Then chai.</p>
      </header>
      {data === undefined && <div role="status" aria-label="Loading" className="skeleton mx-4 mt-5 h-[392px] rounded-[28px]" />}
      {data === null && <RetryCard title="Couldn't load today's question" onRetry={load} className="mx-4 mt-5" />}
      {data && (
        <>
          <div className="mt-5 px-4"><QuestionCard a={data} busy={busy} err={err} onAnswer={answer} /></div>
          {data.result && <Sides a={data} />}
          <p className="mx-4 mt-6 border-l-4 border-marigold py-1 pl-4 font-display text-[19px] leading-snug text-ink">{data.smile}</p>
          <YourFilms a={data} />
          {!!data.rooms?.length && (
            <section className="mt-8 px-4">
              <h2 className="font-display text-[21px] font-semibold text-ink">Talk live</h2>
              <ul className="mt-2 divide-y divide-line">
                {data.rooms.map((r) => (
                  <li key={r.id}>
                    <Link href={`/vibe/${r.id}`} className="press flex min-h-[60px] items-center gap-3 py-2">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[16px] font-semibold text-ink">{r.title}</span>
                        <span className="block text-[13px] text-ink-soft">{r.topic}</span>
                      </span>
                      {r.live > 0 && <span className="flex items-center gap-1.5 text-[13px] font-semibold text-mint-deep"><LiveDot /> {r.live} here</span>}
                      <ChevronRight size={18} className="shrink-0 text-ink-faint" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
      <TalkFeed />
    </div>
  );
}

/** Who said the same, who said otherwise, and a way to meet both. */
function Sides({ a }: { a: AddaData }) {
  const { same, other } = a.result!;
  const plan = a.question.plan;
  const row = (title: string, who: typeof same, said: boolean) =>
    who.length > 0 && (
      <div className="mt-5">
        <h2 className="px-4 text-[15px] font-semibold text-ink">{title}</h2>
        <ul className="no-bar mt-2.5 flex gap-3 overflow-x-auto px-4 pb-1">
          {who.map((p) => (
            <li key={p.id} className="w-[84px] shrink-0">
              <Link href={`/meet/people/${p.id}`} className="press block text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.photo} alt="" loading="lazy" className="mx-auto size-16 rounded-full object-cover" />
                <span className="mt-1.5 block truncate text-[13.5px] font-semibold text-ink">{p.name}</span>
                {said && <span className="line-clamp-2 text-[12px] leading-tight text-ink-soft">{p.said}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  return (
    <section aria-label="Who answered">
      {(same.length > 0 || other.length > 0) && <p className="mx-4 mt-6 text-[14.5px] text-ink-soft">Tap someone to say hi, or make a plan and invite everyone.</p>}
      {row("They said the same as you", same, false)}
      {row("They'd argue with you", other, true)}
      {!same.length && !other.length && <p className="mx-4 mt-5 text-[14px] text-ink-soft">You&apos;re early. As people near you answer, they show up here.</p>}
      <Link href={createHref(plan)} className="press mx-4 mt-5 flex h-12 items-center justify-center gap-1.5 rounded-full bg-mint text-[15px] font-semibold text-white">
        {plan.cta} <ArrowRight size={17} />
      </Link>
    </section>
  );
}

function YourFilms({ a }: { a: AddaData }) {
  return (
    <Link href="/meet/adda/films" className="press mx-4 mt-7 flex items-center gap-3 rounded-[28px] border border-line bg-surface p-5">
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-ink-soft">{a.films.length ? "You'd watch again" : `${cinemaOf(a.cinema).label} films, or any other`}</span>
        <span className="mt-0.5 line-clamp-2 font-display text-[19px] font-semibold leading-snug text-ink">{a.films.length ? a.films.join(", ") : "Which films would you watch again?"}</span>
        {!a.films.length && <span className="mt-1 block text-[13px] text-ink-soft">Pick a few and we&apos;ll show you who else would</span>}
      </span>
      <ChevronRight size={20} className="shrink-0 text-ink-faint" />
    </Link>
  );
}

function TalkFeed() {
  const { profile } = useProfile();
  const [kind, setKind] = useState<TalkId | "">("");
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [myId, setMyId] = useState("");
  const [writing, setWriting] = useState(false);
  const [commentsFor, setCommentsFor] = useState<Post | null>(null);
  const [msg, oops] = useOops();
  const latest = useRef(0); // quick taps: only the last answer counts

  const load = useCallback((k: TalkId | "", cursor?: string) => {
    const n = ++latest.current;
    return fetch(`/api/meet/feed?talk=${k || "all"}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (n !== latest.current) return;
        setMyId(d.me ?? "");
        setPosts((cur) => (cursor ? [...(cur ?? []), ...(d.feed as Post[]).filter((p) => !cur?.some((x) => x.id === p.id))] : (d.feed ?? [])));
        setNext(d.next ?? null);
        setFailed(false);
      })
      .catch(() => n === latest.current && (cursor ? oops("Couldn't load more. Try again.") : setFailed(true)));
  }, [oops]);
  useEffect(() => void load(kind), [load, kind]);

  const patch = (id: string, f: (p: Post) => Post) => setPosts((cur) => cur?.map((x) => (x.id === id ? f(x) : x)) ?? cur);
  async function like(p: Post) {
    const liked = !p.likedByMe;
    const set = (on: boolean) => patch(p.id, (x) => (x.likedByMe === on ? x : { ...x, likedByMe: on, likeCount: x.likeCount + (on ? 1 : -1) }));
    haptic(liked ? "tap" : "tick", liked ? "tap" : null);
    set(liked);
    const r = await fetch("/api/meet/like", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ postId: p.id, liked }) }).catch(() => null);
    if (r?.ok) return;
    set(!liked);
    oops("Couldn't save that like. Try again.");
  }
  async function remove(p: Post) {
    haptic("tick");
    const before = posts;
    setPosts((cur) => cur?.filter((x) => x.id !== p.id) ?? cur);
    const r = await fetch(`/api/meet/posts/${p.id}`, { method: "DELETE" }).catch(() => null);
    if (r?.ok || r?.status === 404) return;
    setPosts(before);
    oops(r ? await errorOf(r, "Couldn't delete that. Try again.") : "Couldn't delete that. Try again.");
  }

  return (
    <section className="mt-8" aria-label="What people think">
      <Oops msg={msg} />
      <div className="flex items-center justify-between gap-3 px-4">
        <h2 className="font-display text-[21px] font-semibold text-ink">What people think</h2>
        <button onClick={() => { haptic("tap", "open"); setWriting(true); }} className="press h-10 shrink-0 rounded-full bg-ink px-4 text-[13.5px] font-semibold text-bg">Say something</button>
      </div>
      <div className="no-bar mt-3 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label="Show">
        {[{ id: "" as const, label: "Everything" }, ...TALKS].map((t) => (
          <button key={t.id} role="radio" aria-checked={kind === t.id} onClick={() => { if (kind === t.id) return; haptic("tick"); setPosts(null); setNext(null); setKind(t.id); }} className={`press min-h-10 shrink-0 rounded-full px-4 text-[13.5px] font-semibold transition-colors ${kind === t.id ? "bg-ink text-bg" : "bg-surface-2 text-ink-soft"}`}>{t.label}</button>
        ))}
      </div>
      <div className="mt-5 space-y-8">
        {failed && !posts ? (
          <RetryCard title="Couldn't load this" onRetry={() => { setFailed(false); load(kind); }} />
        ) : posts === null ? (
          <div className="px-4" role="status" aria-label="Loading posts"><CardSkeleton /></div>
        ) : posts.length === 0 ? (
          <div className="mx-4 rounded-3xl border border-dashed border-line-strong bg-surface px-6 py-9 text-center">
            <p className="font-display text-lg font-semibold text-ink">Nobody has said anything yet</p>
            <p className="mt-1 text-[13.5px] text-ink-soft">Seen a film, a match or a good app lately? Yours can be the first word.</p>
          </div>
        ) : (
          posts.map((p) => <PostCard key={p.id} post={p} mine={p.author.id === myId} onDelete={remove} onLike={like} onComments={setCommentsFor} onVote={() => {}} />)
        )}
        {next && <button onClick={() => load(kind, next)} className="press mx-4 h-11 w-[calc(100%-2rem)] rounded-full bg-surface-2 text-[14px] font-semibold text-ink">Show more</button>}
      </div>
      <AnimatePresence>
        {writing && <TalkComposer start={kind || "film"} isPrivate={profile?.privacy === "private"} onClose={() => setWriting(false)} onPosted={() => { setWriting(false); load(kind); }} />}
      </AnimatePresence>
      <AnimatePresence>
        {commentsFor && (
          <CommentsSheet post={commentsFor} mine={commentsFor.author.id === myId} onClose={() => setCommentsFor(null)} onAdded={(id) => patch(id, (x) => ({ ...x, commentCount: x.commentCount + 1 }))} onRemoved={(id) => patch(id, (x) => ({ ...x, commentCount: Math.max(0, x.commentCount - 1) }))} />
        )}
      </AnimatePresence>
    </section>
  );
}
