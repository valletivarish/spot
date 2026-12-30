"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Heart, MessageCircle, Send, MapPin, ArrowUp, Trash2, Ellipsis } from "lucide-react";
import Link from "next/link";
import { LikeBurst } from "@/components/LikeBurst";
import { Tick } from "@/components/ui";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import { useDialog } from "@/components/useDialog";
import { haptic } from "@/lib/haptics";
import { momentLabel } from "@/lib/moments";
import { createHref } from "@/components/Adda";
import { talkOf, verdictLabel } from "@/lib/adda";
import { first, type Comment, type Post } from "./types";

const SPRING = { type: "spring", stiffness: 420, damping: 30 } as const;

/** One post in the Friends feed: who, when and which part of their day, the photo, then like, comment, share. */
export function PostCard({ post: p, mine, onDelete, onLike, onComments, onVote }: {
  post: Post;
  mine?: boolean;
  onDelete?: (p: Post) => void;
  onLike: (p: Post) => void;
  onComments: (p: Post) => void;
  onVote: (p: Post, option: number) => void;
}) {
  const reduce = useReducedMotion();
  const [pop, setPop] = useState(0); // double-tap heart
  const [burst, setBurst] = useState(0);
  const [copied, setCopied] = useState(false);
  const [asking, setAsking] = useState(false);
  const moment = momentLabel(p.moment);
  const [shown, setShown] = useState(false);
  const talk = p.talk ? talkOf(p.talk.kind) : null;
  // someone else's spoilers stay covered until you ask
  const covered = Boolean(p.talk?.spoiler) && !mine && !shown;
  // what it's about sits inside the same white card every post has, so a film post and any other post look alike
  const topic = p.talk && talk && (
    <p className="flex items-center justify-between gap-3">
      <span className="min-w-0 break-words text-[14px] leading-snug text-ink"><span className="text-ink-soft">{talk.label}: </span><span className="font-semibold">{p.talk.about}</span></span>
      {p.talk.verdict && <span className="shrink-0 rounded-full bg-mint-soft px-3 py-1 text-[12.5px] font-semibold text-mint-deep">{verdictLabel(p.talk.verdict)}</span>}
    </p>
  );

  const like = () => {
    if (!p.likedByMe) setBurst((n) => n + 1);
    onLike(p);
  };
  const doubleTap = () => {
    setPop((n) => n + 1);
    if (!p.likedByMe) like();
    else haptic("tick");
  };
  async function share() {
    haptic("tap");
    const url = `${location.origin}/meet?post=${p.id}`;
    const text = `${first(p.author.name)} on Spot: ${p.text}`;
    if (navigator.share) return void (await navigator.share({ text, url }).catch(() => {}));
    const ok = await navigator.clipboard?.writeText(`${text} ${url}`).then(() => true, () => false);
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <article id={`post-${p.id}`} className="scroll-mt-24 px-4" aria-label={`Post by ${p.author.name}`}>
      <header className="flex items-center gap-2.5">
        <Link href={`/meet/people/${p.author.id}`} className="flex min-w-0 flex-1 items-center gap-2.5">
          <img loading="lazy" decoding="async" src={p.author.photo} alt="" className="size-9 rounded-full object-cover" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[14px] font-semibold text-ink">{p.author.name}</span>
            <span className="block truncate text-[12px] text-ink-faint">{[p.neighborhood, p.ago, p.audience].filter(Boolean).join(" · ")}</span>
          </span>
        </Link>
        {moment && <span className="shrink-0 rounded-full bg-mint-soft px-2.5 py-1 text-[11.5px] font-semibold text-mint-deep">{moment}</span>}
        {mine && onDelete && (
          <button onClick={() => setAsking(true)} aria-label="Delete post" className="press -mr-2 grid size-10 shrink-0 place-items-center rounded-full text-ink-faint">
            <Ellipsis size={20} />
          </button>
        )}
      </header>
      <AnimatePresence>
        {asking && onDelete && (
          <ConfirmSheet
            title="Delete this post?"
            body="It goes from the feed for everyone, along with its likes and comments. This can't be undone."
            confirm="Delete post"
            onClose={() => setAsking(false)}
            onConfirm={() => {
              setAsking(false);
              onDelete(p);
              return null;
            }}
          />
        )}
      </AnimatePresence>

      {covered ? (
        <button onClick={() => { haptic("tick"); setShown(true); }} className="press mt-2.5 block w-full rounded-3xl bg-surface-2 px-5 py-7 text-center">
          <span className="block font-display text-[19px] font-semibold text-ink">Spoilers inside</span>
          <span className="mt-0.5 block text-[13.5px] text-ink-soft">Tap when you&apos;re ready</span>
        </button>
      ) : p.image ? (
        <div className="relative mt-2.5 select-none overflow-hidden rounded-3xl bg-surface-2" onDoubleClick={doubleTap}>
          <img src={p.image} alt="" loading="lazy" draggable={false} className="aspect-[4/5] w-full object-cover" />
          <AnimatePresence>
            {pop > 0 && (
              <motion.span
                key={pop}
                className="pointer-events-none absolute inset-0 grid place-items-center text-white"
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                animate={reduce ? { opacity: [0, 1, 0] } : { opacity: [0, 1, 1, 0], scale: [0.6, 1.08, 1, 1.15] }}
                transition={{ duration: 0.9, times: [0, 0.25, 0.7, 1], ease: "easeOut" }}
                onAnimationComplete={() => setPop(0)}
              >
                <Heart size={96} fill="currentColor" strokeWidth={0} style={{ filter: "drop-shadow(0 8px 24px rgba(0,0,0,0.35))" }} />
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      ) : (
        p.text && !p.poll && (
          <div className="mt-2.5 rounded-3xl bg-surface px-5 py-6" style={{ boxShadow: "var(--shadow-card)" }}>
            {topic && <div className="mb-4 border-b border-line pb-3.5">{topic}</div>}
            <p className="break-words font-display text-[22px] leading-snug text-ink">{p.text}</p>
          </div>
        )
      )}
      {topic && (covered || p.image) && <div className="mt-2.5">{topic}</div>}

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
      {p.poll && <PollView post={p} onVote={onVote} />}

      <div className="mt-2 flex items-center gap-1 text-ink">
        <button onClick={like} aria-pressed={p.likedByMe} aria-label={p.likedByMe ? "Unlike" : "Like"} className="press relative -ml-2 grid size-10 place-items-center rounded-full">
          {burst > 0 && !reduce && <LikeBurst key={burst} color="var(--rose)" />}
          <motion.span key={`h${burst}`} initial={burst && !reduce ? { scale: 0.7 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}>
            <Heart size={24} className={p.likedByMe ? "text-rose" : ""} fill={p.likedByMe ? "currentColor" : "none"} strokeWidth={1.9} />
          </motion.span>
        </button>
        <button onClick={() => onComments(p)} aria-label="Comments" className="press grid size-10 place-items-center rounded-full">
          <MessageCircle size={23} strokeWidth={1.9} />
        </button>
        <button onClick={share} aria-label="Share" className="press grid size-10 place-items-center rounded-full">
          <Send size={22} strokeWidth={1.9} />
        </button>
        <AnimatePresence>
          {copied && (
            <motion.span role="status" initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="text-[12.5px] font-semibold text-mint-deep">
              Link copied
            </motion.span>
          )}
        </AnimatePresence>
        {p.talk && talk?.go && (
          <Link href={createHref(talk.plan(p.talk.about))} className="press ml-auto inline-flex h-9 items-center rounded-full bg-mint-soft px-4 text-[13px] font-semibold text-mint-deep">
            {talk.go}
          </Link>
        )}
      </div>

      {p.likeCount > 0 && (
        <p className="text-[13.5px] text-ink">
          {p.likers.length > 0 ? (
            <>
              Liked by <span className="font-semibold">{p.likers[0]}</span>
              {p.likeCount > 1 && (
                <>
                  {" "}and <span className="font-semibold"><Tick n={p.likeCount - 1} /> {p.likeCount - 1 === 1 ? "other" : "others"}</span>
                </>
              )}
            </>
          ) : (
            <span className="font-semibold"><Tick n={p.likeCount} /> {p.likeCount === 1 ? "like" : "likes"}</span>
          )}
        </p>
      )}
      {p.text && p.image && !covered && (
        <p className="mt-0.5 break-words text-[14px] leading-snug text-ink">
          <span className="font-semibold">{first(p.author.name)}</span> {p.text}
        </p>
      )}
      {p.commentCount > 0 && (
        <button onClick={() => onComments(p)} className="mt-0.5 inline-flex min-h-8 items-center text-[13.5px] text-ink-faint">
          {p.commentCount === 1 ? "View 1 comment" : `View all ${p.commentCount} comments`}
        </button>
      )}
    </article>
  );
}

function PollView({ post: p, onVote }: { post: Post; onVote: (p: Post, option: number) => void }) {
  const poll = p.poll!;
  const voted = poll.myVote !== null;
  return (
    <div className="mt-2.5 space-y-1.5 rounded-3xl bg-surface p-4" style={{ boxShadow: "var(--shadow-card)" }}>
      {p.text && <p className="mb-2 font-display text-[19px] leading-snug text-ink">{p.text}</p>}
      {poll.options.map((opt, i) => {
        const pct = poll.total ? Math.round((poll.counts[i] / poll.total) * 100) : 0;
        const mine = poll.myVote === i;
        return (
          <button key={i} onClick={() => onVote(p, i)} disabled={voted} className="press relative block w-full overflow-hidden rounded-xl border border-line-strong px-3 py-2 text-left disabled:cursor-default">
            {voted && (
              <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: pct / 100 }} transition={{ ...SPRING, delay: i * 0.04 }} className={`absolute inset-0 origin-left ${mine ? "bg-mint-soft" : "bg-surface-2"}`} />
            )}
            <span className="relative flex items-center justify-between gap-2">
              <span className={`text-[13px] font-semibold ${mine ? "text-mint-deep" : "text-ink"}`}>{opt}</span>
              {voted && <span className="tnum shrink-0 text-[12px] font-semibold text-ink-soft">{pct}%</span>}
            </span>
          </button>
        );
      })}
      <p className="pt-0.5 text-[11px] text-ink-faint"><Tick n={poll.total} /> {poll.total === 1 ? "vote" : "votes"}</p>
    </div>
  );
}

/** Bottom sheet with a post's comments and a box to add one. */
export function CommentsSheet({ post, mine, onClose, onAdded, onRemoved }: { post: Post; mine?: boolean; onClose: () => void; onAdded: (postId: string) => void; onRemoved?: (postId: string) => void }) {
  const [rows, setRows] = useState<Comment[] | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [askDel, setAskDel] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/meet/posts/${post.id}/comments`).then((r) => r.json()).then((d) => setRows(d.comments ?? [])).catch(() => setRows([]));
  }, [post.id]);

  async function remove(c: Comment) {
    setAskDel(null);
    const at = rows?.findIndex((x) => x.id === c.id) ?? -1;
    setRows((cur) => cur?.filter((x) => x.id !== c.id) ?? cur);
    onRemoved?.(post.id);
    haptic("tick");
    const r = await fetch(`/api/meet/posts/${post.id}/comments?commentId=${encodeURIComponent(c.id)}`, { method: "DELETE" }).catch(() => null);
    if (r?.ok || r?.status === 404) return;
    // put it back where it was
    setRows((cur) => {
      if (!cur || cur.some((x) => x.id === c.id)) return cur;
      const next = [...cur];
      next.splice(Math.min(Math.max(at, 0), next.length), 0, c);
      return next;
    });
    onAdded(post.id);
    setErr("Couldn't delete that comment. Try again");
    haptic("warning");
  }
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [rows?.length]);
  const box = useDialog(onClose);

  async function send() {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    const r = await fetch(`/api/meet/posts/${post.id}/comments`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: body }) }).catch(() => null);
    const c = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok || !c?.id) {
      setErr(typeof c?.error === "string" && c.error.length < 120 ? c.error : r?.status === 429 ? "One sec, then send again" : "Couldn't post that. Try again");
      return haptic("warning");
    }
    setErr("");
    haptic("tap", "send");
    setText("");
    setRows((cur) => [...(cur ?? []), c]);
    onAdded(post.id);
  }

  return (
    <>
      <motion.div className="fixed inset-0 z-50 bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label="Comments"
        className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[80dvh] max-w-[440px] flex-col rounded-t-[28px] bg-surface pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        style={{ boxShadow: "var(--shadow-pop)" }}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%", transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
        transition={{ type: "spring", stiffness: 380, damping: 38 }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.5 }}
        onDragEnd={(_e, i) => (i.offset.y > 90 || i.velocity.y > 500) && onClose()}
      >
        <div className="mx-auto mb-1 mt-2.5 h-1 w-10 rounded-full bg-line-strong" />
        <p className="border-b border-line pb-3 pt-1 text-center text-[15px] font-semibold text-ink">Comments</p>
        {post.talk?.spoiler && <p className="px-4 pt-3 text-center text-[13px] font-medium text-ink-soft">Comments here may have spoilers</p>}
        <div className="min-h-[160px] flex-1 overflow-y-auto px-4 py-3">
          {rows === null ? (
            <p className="py-8 text-center text-[13px] text-ink-faint">Loading</p>
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-ink-soft">{mine ? "No comments yet" : `No comments yet. Say something nice to ${first(post.author.name)}`}</p>
          ) : (
            rows.map((c) => (
              <motion.div key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="flex gap-3 py-2">
                <img loading="lazy" decoding="async" src={c.author.photo} alt="" className="size-8 shrink-0 rounded-full object-cover" />
                <p className="min-w-0 flex-1 break-words text-[14px] leading-snug text-ink">
                  <span className="font-semibold">{first(c.author.name)}</span> {c.text}
                </p>
                {c.canDelete && (
                  askDel === c.id ? (
                    <span className="flex shrink-0 items-center gap-1.5">
                      <button onClick={() => setAskDel(null)} className="press h-8 rounded-full bg-surface-2 px-3 text-[12.5px] font-semibold text-ink-soft">Keep</button>
                      <button onClick={() => remove(c)} className="press h-8 rounded-full bg-rose px-3 text-[12.5px] font-semibold text-white">Delete</button>
                    </span>
                  ) : (
                    <button onClick={() => setAskDel(c.id)} aria-label="Delete comment" className="press -mr-1.5 grid size-8 shrink-0 place-items-center rounded-full text-ink-faint">
                      <Trash2 size={15} />
                    </button>
                  )
                )}
              </motion.div>
            ))
          )}
          <div ref={end} />
        </div>
        {err && <p role="alert" className="px-4 pb-1.5 text-[12.5px] font-medium text-rose">{err}</p>}
        <div className="flex items-center gap-2 border-t border-line px-3 pt-2.5">
          <input
            value={text}
            onChange={(e) => (setText(e.target.value), setErr(""))}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Add a comment"
            aria-label="Add a comment"
            maxLength={300}
            className="h-11 flex-1 rounded-full border border-line-strong bg-bg-2 px-4 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-ink-faint"
          />
          <button onClick={send} disabled={!text.trim() || busy} aria-label="Post comment" className="press grid size-11 shrink-0 place-items-center rounded-full bg-mint text-white transition-opacity disabled:opacity-35">
            <ArrowUp size={19} strokeWidth={2.5} />
          </button>
        </div>
      </motion.div>
    </>
  );
}
