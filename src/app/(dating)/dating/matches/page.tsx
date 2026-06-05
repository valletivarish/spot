"use client";

import Link from "next/link";
import useSWR from "swr";
import { Sparkles } from "lucide-react";
import { fetcher } from "@/lib/client";
import { relativeTime } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";

type Chat = { id: string; kind: string; title: string; seed?: string; lastMessage?: string; lastMessageAt?: string };

export default function Matches() {
  const { data } = useSWR<{ chats: Chat[] }>("/api/chats", fetcher);
  const matches = data?.chats?.filter((c) => c.kind === "dm") ?? [];

  return (
    <div className="pb-24">
      <header className="px-4 pb-1 pt-4">
        <h1 className="flex items-center gap-1.5 font-display text-2xl font-extrabold text-ink"><Sparkles size={20} className="text-rose" /> Matches</h1>
      </header>
      {!data ? (
        <div className="space-y-2 px-4 pt-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : matches.length ? (
        <div className="pt-1">
          {matches.map((c) => (
            <Link key={c.id} href={`/chats/${c.id}`} className="press flex items-center gap-3 border-b border-line px-4 py-3">
              <Avatar name={c.title} seed={c.seed} size={48} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="line-clamp-1 font-display font-bold text-ink">{c.title}</span>
                  {c.lastMessageAt && <span className="shrink-0 text-xs text-ink-faint">{relativeTime(c.lastMessageAt)}</span>}
                </div>
                <p className="line-clamp-1 text-sm text-ink-soft">{c.lastMessage ?? "You matched. Say hi!"}</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Sparkles size={26} className="text-rose" />} title="No matches yet"
          hint="Like people in Discover. When you both like each other, you'll match here." />
      )}
    </div>
  );
}
