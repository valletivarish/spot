"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { ArrowLeft } from "lucide-react";
import { fetcher } from "@/lib/client";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { relativeTime } from "@/lib/utils";

type Note = { id: string; emoji: string; title: string; text: string; href: string; createdAt: string };

export default function NotificationsPage() {
  const router = useRouter();
  const { data } = useSWR<{ notifications: Note[] }>("/api/notifications", fetcher);

  return (
    <div>
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur-xl">
        <button onClick={() => router.back()} className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></button>
        <h1 className="font-display text-lg font-extrabold text-ink">Notifications</h1>
      </header>

      {!data ? (
        <div className="space-y-2 px-4 pt-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : data.notifications.length ? (
        <div>
          {data.notifications.map((n) => (
            <Link key={n.id} href={n.href} className="flex items-start gap-3 border-b border-line px-4 py-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-lg">{n.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">{n.title}</p>
                <p className="text-sm text-ink-soft">{n.text}</p>
              </div>
              <span className="shrink-0 text-xs text-ink-faint">{relativeTime(n.createdAt)}</span>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState title="All caught up" hint="RSVP to a Spot and reminders show up here." />
      )}
    </div>
  );
}
