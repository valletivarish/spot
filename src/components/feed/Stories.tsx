"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Plus, X, Trash2 } from "lucide-react";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import { useDialog } from "@/components/useDialog";
import { haptic } from "@/lib/haptics";
import { momentLabel } from "@/lib/moments";
import { first, type Story } from "./types";

// Stories: people in your city who posted in the last day. Seen ones lose their ring
// (remembered on this device). Tapping plays their day, oldest first.
const KEY = "spot:seen-stories";
const SHOW_MS = 5000;
const seen = () => (typeof window === "undefined" ? "" : localStorage.getItem(KEY) ?? "");
const subscribe = (cb: () => void) => {
  addEventListener(KEY, cb);
  return () => removeEventListener(KEY, cb);
};
function markSeen(ids: string[]) {
  const all = new Set(seen().split(",").filter(Boolean));
  ids.forEach((i) => all.add(i));
  localStorage.setItem(KEY, [...all].slice(-400).join(","));
  dispatchEvent(new Event(KEY));
}

export function StoriesRow({ stories, me, onCompose, onDelete }: { stories: Story[]; me: { photo: string } | null; onCompose: () => void; onDelete?: (postId: string) => void }) {
  const seenIds = useSyncExternalStore(subscribe, seen, () => "");
  // the order is frozen when a story opens: watching re-sorts the row (seen move last),
  // and the viewer must not follow that re-sort
  const [open, setOpen] = useState<{ list: Story[]; i: number } | null>(null);
  const others = stories.filter((s) => !s.mine);
  const mine = stories.find((s) => s.mine);
  const compose = () => {
    haptic("tap", "open");
    onCompose();
  };
  const isSeen = (s: Story) => s.posts.every((p) => seenIds.includes(p.id));
  // unseen first, then seen, each newest first
  const order = [...others.filter((s) => !isSeen(s)), ...others.filter(isSeen)];

  return (
    <>
      <div className="no-bar -mb-1 flex gap-3.5 overflow-x-auto px-4 pb-1 pt-1" aria-label="Stories">
        {/* Your day: with posts today the avatar plays them and the + adds another */}
        <div className="relative flex w-[68px] shrink-0 flex-col items-center gap-1.5">
          <button
            onClick={() => {
              if (!mine) return compose();
              haptic("tap", "open");
              setOpen({ list: [mine], i: 0 });
            }}
            className="press flex w-full flex-col items-center gap-1.5"
            aria-label={mine ? "Watch your day" : "Share your day"}
          >
            <span className={`block rounded-full p-[2.5px] ${mine ? "bg-mint" : ""}`}>
              <span className={`block overflow-hidden rounded-full bg-surface-2 ${mine ? "size-[61px] border-2 border-bg" : "size-[64px] ring-2 ring-line ring-offset-2 ring-offset-bg"}`}>
                {me && <img loading="lazy" decoding="async" src={me.photo} alt="" className="size-full object-cover" />}
              </span>
            </span>
            <span className="w-full truncate text-center text-[11.5px] text-ink-soft">Your day</span>
          </button>
          <button
            onClick={compose}
            aria-label="Share your day"
            tabIndex={mine ? 0 : -1}
            aria-hidden={mine ? undefined : true}
            className="press absolute right-0 top-[44px] grid size-6 place-items-center rounded-full border-2 border-bg bg-mint text-white"
          >
            <Plus size={14} strokeWidth={3} />
          </button>
        </div>
        {order.map((s) => {
          const fresh = !isSeen(s);
          return (
            <button
              key={s.id}
              onClick={() => {
                haptic("tap", "open");
                setOpen({ list: order, i: order.indexOf(s) });
              }}
              className="press flex w-[68px] shrink-0 flex-col items-center gap-1.5"
              aria-label={`${s.name}'s day${fresh ? ", new" : ""}`}
            >
              <span className={`rounded-full p-[2.5px] ${fresh ? "bg-gradient-to-tr from-mint via-[#2fd3a0] to-[#ffc65a]" : "bg-line-strong"}`}>
                <span className="block rounded-full bg-bg p-[2px]">
                  <img loading="lazy" decoding="async" src={s.photo} alt="" className="size-[57px] rounded-full object-cover" />
                </span>
              </span>
              <span className={`w-full truncate text-center text-[11.5px] ${fresh ? "font-semibold text-ink" : "text-ink-faint"}`}>{first(s.name)}</span>
            </button>
          );
        })}
      </div>
      <AnimatePresence>{open && <StoryViewer stories={open.list} start={open.i} onClose={() => setOpen(null)} onDelete={onDelete} />}</AnimatePresence>
    </>
  );
}

function StoryViewer({ stories, start, onClose, onDelete }: { stories: Story[]; start: number; onClose: () => void; onDelete?: (postId: string) => void }) {
  const [asking, setAsking] = useState(false);
  const reduce = useReducedMotion();
  // pick up where you left off: the first post of theirs you haven't watched
  const [at, setAt] = useState(() => {
    const ids = seen();
    const p = stories[start]?.posts.findIndex((x) => !ids.includes(x.id)) ?? 0;
    return { s: start, p: Math.max(0, p) };
  });
  const box = useDialog(onClose);
  const story = stories[at.s];
  const post = story?.posts[at.p];

  useEffect(() => {
    if (post) markSeen([post.id]);
  }, [post]);

  const step = (dir: 1 | -1) =>
    setAt(({ s, p }) => {
      const np = p + dir;
      if (np >= 0 && np < stories[s].posts.length) return { s, p: np };
      const ns = s + dir;
      if (ns < 0) return { s: 0, p: 0 };
      if (ns >= stories.length) {
        queueMicrotask(onClose);
        return { s, p };
      }
      return { s: ns, p: dir === 1 ? 0 : stories[ns].posts.length - 1 };
    });

  useEffect(() => {
    if (asking) return;
    const t = setTimeout(() => step(1), SHOW_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart the timer on every slide
  }, [at.s, at.p, asking]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => (e.key === "ArrowRight" ? step(1) : e.key === "ArrowLeft" ? step(-1) : null);
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- step only reads state through its setter
  }, [onClose]);

  if (!story || !post) return null;
  const moment = momentLabel(post.moment);

  return (
    <motion.div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label={`${story.name}'s day`}
      className="fixed inset-0 z-[60] mx-auto max-w-[440px] overflow-hidden bg-black text-white"
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
      transition={{ type: "spring", stiffness: 340, damping: 32 }}
      drag={reduce ? false : "y"}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.6 }}
      onDragEnd={(_e, i) => (i.offset.y > 110 || i.velocity.y > 600) && onClose()}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={post.id}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {post.image ? (
            <img loading="lazy" decoding="async" src={post.image} alt="" className="size-full object-cover" draggable={false} />
          ) : (
            <div className="grid size-full place-items-center bg-gradient-to-br from-mint-deep to-[#0b3d2a] px-8">
              <p className="text-center font-display text-[30px] leading-tight">{post.text}</p>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent via-25% to-transparent" />
          {post.image && post.text && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-16">
              <p className="text-[17px] leading-snug">{post.text}</p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* progress, one bar per post of this person */}
      <div className="absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] flex gap-1">
        {story.posts.map((x, i) => (
          <span key={x.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
            {i < at.p && <span className="block size-full bg-white" />}
            {i === at.p && (
              <motion.span
                key={`${at.s}-${at.p}`}
                className="block size-full origin-left bg-white"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: SHOW_MS / 1000, ease: "linear" }}
              />
            )}
          </span>
        ))}
      </div>
      <div className="absolute inset-x-3 top-[max(1.6rem,calc(env(safe-area-inset-top)+0.85rem))] flex items-center gap-2.5">
        <img loading="lazy" decoding="async" src={story.photo} alt="" className="size-8 rounded-full object-cover" />
        <p className="text-[14px] font-semibold">{first(story.name)}</p>
        <p className="text-[13px] text-white/70">{post.ago}</p>
        {moment && <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11.5px] font-semibold backdrop-blur">{moment}</span>}
        {story.mine && onDelete ? (
          <button onClick={() => setAsking(true)} aria-label="Delete this story" className="press ml-auto grid size-9 place-items-center rounded-full">
            <Trash2 size={19} />
          </button>
        ) : (
          <span className="ml-auto" />
        )}
        <button onClick={onClose} aria-label="Close" className="press grid size-9 place-items-center rounded-full">
          <X size={22} />
        </button>
      </div>
      <AnimatePresence>
        {asking && onDelete && (
          <ConfirmSheet
            title="Delete this story?"
            body="It goes for everyone, along with its likes and comments. This can't be undone."
            confirm="Delete story"
            onClose={() => setAsking(false)}
            onConfirm={() => {
              onDelete(post.id);
              onClose();
              return null;
            }}
          />
        )}
      </AnimatePresence>

      {/* tap left to go back, right to go on */}
      <button aria-label="Previous" className="absolute bottom-0 left-0 top-20 w-1/3" onClick={() => step(-1)} />
      <button aria-label="Next" className="absolute bottom-0 right-0 top-20 w-2/3" onClick={() => step(1)} />
    </motion.div>
  );
}
