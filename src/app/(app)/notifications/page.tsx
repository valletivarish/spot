"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { ArrowLeft, Bell, Flame, CheckCircle2, XCircle, Sparkles, Clock } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { fetcher } from "@/lib/client";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { relativeTime, cn } from "@/lib/utils";

type Note = { id: string; kind: string; title: string; text: string; href: string; createdAt: string };
const ICON: Record<string, LucideIcon> = { reminder: Clock, host: Flame, confirm: CheckCircle2, cancel: XCircle, system: Sparkles };
const TONE: Record<string, string> = { reminder: "text-dusk bg-dusk-soft", host: "text-coral bg-coral-soft", confirm: "text-green bg-green-soft", cancel: "text-coral-ink bg-coral-soft", system: "text-ink-soft bg-surface-2" };

export default function NotificationsPage() {
  const router = useRouter();
  const { data } = useSWR<{ notifications: Note[] }>("/api/notifications", fetcher);

  return (
    <div>
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur-xl">
        <button onClick={() => router.back()} className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></button>
        <h1 className="flex items-center gap-1.5 font-display text-lg font-extrabold text-ink"><Bell size={18} /> Notifications</h1>
      </header>

      {!data ? (
        <div className="space-y-2 px-4 pt-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : data.notifications.length ? (
        <div>
          {data.notifications.map((n) => {
            const Icon = ICON[n.kind] ?? Bell;
            return (
              <Link key={n.id} href={n.href} className="flex items-start gap-3 border-b border-line px-4 py-3.5">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", TONE[n.kind] ?? "bg-surface-2 text-ink-soft")}><Icon size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{n.title}</p>
                  <p className="text-sm text-ink-soft">{n.text}</p>
                </div>
                <span className="shrink-0 text-xs text-ink-faint">{relativeTime(n.createdAt)}</span>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState title="All caught up" hint="RSVP to a Spot and reminders show up here." />
      )}
    </div>
  );
}
