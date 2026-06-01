"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Share2, MapPin, Camera } from "lucide-react";
import type { PostDTO } from "@/lib/dto";
import { Avatar } from "./ui/Avatar";
import { Tag } from "./ui/Tag";
import { avatarGradient, relativeTime, cn } from "@/lib/utils";
import { apiPost } from "@/lib/client";
import { useApp } from "./app/AppContext";
import { FollowButton } from "./FollowButton";
import { ShareSheet } from "./ShareSheet";
import { CommentsSheet } from "./CommentsSheet";

export function PostCard({ post }: { post: PostDTO }) {
  const { user } = useApp();
  const canFollow = !!post.author?.username && post.authorId !== user?.id;
  const [liked, setLiked] = useState(!!post.liked);
  const [share, setShare] = useState(false);
  const [comments, setComments] = useState(false);
  const [cCount, setCCount] = useState(post.commentCount);
  const [count, setCount] = useState(post.likeCount);

  async function toggle() {
    setLiked((v) => !v);
    setCount((c) => c + (liked ? -1 : 1));
    try {
      const r = await apiPost<{ liked: boolean; likeCount: number }>(`/api/posts/${post.id}/like`);
      setLiked(r.liked); setCount(r.likeCount);
    } catch { setLiked((v) => !v); setCount((c) => c + (liked ? 1 : -1)); }
  }

  const totalVotes = post.poll?.reduce((n, o) => n + o.votes.length, 0) ?? 0;

  return (
    <article className="border-b border-line px-4 py-4">
      <div className="flex items-center gap-2.5">
        <Link href={`/u/${post.author?.username ?? ""}`} className="flex min-w-0 flex-1 items-center gap-2.5">
          <Avatar name={post.author?.name ?? "?"} seed={post.author?.avatarSeed} size={40} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-[15px] font-bold text-ink">{post.author?.name}</span>
              {post.sponsoredBy && <Tag tone="amber">Promoted</Tag>}
            </div>
            <span className="text-xs text-ink-faint">{post.neighborhood} · {relativeTime(post.createdAt)}</span>
          </div>
        </Link>
        {canFollow && <FollowButton userId={post.authorId} username={post.author!.username} size="sm" />}
      </div>

      {post.text && <p className="mt-2.5 whitespace-pre-wrap text-[15px] leading-relaxed text-ink">{post.text}</p>}

      {post.kind === "photo" && post.photoSeed && (
        <div className="relative mt-3 grid h-52 place-items-center overflow-hidden rounded-2xl" style={{ background: avatarGradient(post.photoSeed).css }}>
          <Camera className="text-white/70" size={36} />
        </div>
      )}

      {post.checkinVenueName && (
        <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-sm font-semibold text-ink-soft">
          <MapPin size={14} className="text-coral" /> {post.checkinVenueName}
        </div>
      )}

      {post.poll && (
        <div className="mt-3 space-y-2">
          {post.poll.map((o, i) => {
            const pct = totalVotes ? Math.round((o.votes.length / totalVotes) * 100) : 0;
            return (
              <div key={i} className="relative overflow-hidden rounded-xl border border-line bg-surface-2 px-3 py-2.5">
                <div className="absolute inset-y-0 left-0 bg-coral-soft" style={{ width: `${pct}%` }} />
                <div className="relative flex justify-between text-sm font-semibold text-ink">
                  <span>{o.text}</span><span className="tabular-nums text-ink-soft">{pct}%</span>
                </div>
              </div>
            );
          })}
          <p className="text-xs text-ink-faint">{totalVotes} votes</p>
        </div>
      )}

      <div className="mt-3 flex items-center gap-5 text-ink-faint">
        <button onClick={toggle} className={cn("flex items-center gap-1.5 text-sm font-semibold", liked && "text-coral")}>
          <Heart size={18} fill={liked ? "currentColor" : "none"} /> {count}
        </button>
        <button onClick={() => setComments(true)} className="flex items-center gap-1.5 text-sm font-semibold transition-colors hover:text-ink"><MessageCircle size={18} /> {cCount}</button>
        <button onClick={() => setShare(true)} aria-label="Share" className="ml-auto"><Share2 size={18} /></button>
      </div>

      <CommentsSheet postId={post.id} open={comments} onClose={() => setComments(false)} onAdded={() => setCCount((c) => c + 1)} />
      <ShareSheet
        open={share}
        onClose={() => setShare(false)}
        title={post.author?.name ?? "Spot"}
        message={`${post.author?.name ?? "Someone"} on Spot: ${post.text ?? "shared a moment"}`}
        url={`${typeof window !== "undefined" ? window.location.origin : ""}/u/${post.author?.username ?? ""}`}
      />
    </article>
  );
}
