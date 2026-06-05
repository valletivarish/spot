"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/lib/client";
import { AppHeader } from "@/components/app/AppHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { Users, MapPin } from "lucide-react";
import { WavesInbox } from "@/components/WavesInbox";
import { avatarGradient, relativeTime, cn } from "@/lib/utils";

type Chat = { id: string; kind: string; title: string; subtitle?: string; seed?: string; lastMessage?: string; lastMessageAt?: string };
const TABS = [{ id: "all", label: "All" }, { id: "activity", label: "Activity" }, { id: "group", label: "Group" }];

export default function ChatsPage() {
  const { data } = useSWR<{ chats: Chat[] }>("/api/chats", fetcher);
  const [tab, setTab] = useState("all");
  const chats = data?.chats?.filter((c) => tab === "all" || c.kind === tab);

  return (
    <div>
      <AppHeader title="Chats" subtitle="Your activity & community threads" />
      <WavesInbox />
      <div className="no-scrollbar flex gap-2 px-4 py-2.5">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={cn("rounded-full px-3.5 py-1.5 text-sm font-semibold", tab === t.id ? "bg-ink text-paper" : "bg-surface-2 text-ink-soft")}>{t.label}</button>
        ))}
      </div>

      {!data ? (
        <div className="space-y-2 px-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : chats && chats.length ? (
        <div>
          {chats.map((c) => (
            <Link key={c.id} href={`/chats/${c.id}`} className="flex items-center gap-3 border-b border-line px-4 py-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-lg font-bold text-white" style={{ background: avatarGradient(c.seed ?? c.title).css }}>
                {c.kind === "group" ? <Users size={20} /> : <MapPin size={20} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="line-clamp-1 font-display font-bold text-ink">{c.title}</span>
                  {c.lastMessageAt && <span className="shrink-0 text-xs text-ink-faint">{relativeTime(c.lastMessageAt)}</span>}
                </div>
                <p className="line-clamp-1 text-sm text-ink-soft">{c.lastMessage ?? c.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState title="No conversations yet" hint="Join a Spot or a group, the chat starts here."
          action={<Link href="/spots"><Button>Find a Spot</Button></Link>} />
      )}
    </div>
  );
}
