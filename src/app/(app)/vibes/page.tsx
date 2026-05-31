"use client";

import Link from "next/link";
import useSWR from "swr";
import { Radio } from "lucide-react";
import { fetcher } from "@/lib/client";
import { AppHeader } from "@/components/app/AppHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Avatar } from "@/components/ui/Avatar";
import type { VibeDTO } from "@/lib/dto";

export default function VibesPage() {
  const { data } = useSWR<{ vibes: VibeDTO[] }>("/api/vibes", fetcher);

  const vibes = data?.vibes ?? [];
  const isLoading = !data;

  return (
    <div>
      <AppHeader title="Vibes" subtitle="Live rooms near you" />

      <div className="px-4 pt-4">
        <Link href="/create/vibe">
          <Button block>Start a vibe</Button>
        </Link>
      </div>

      <div className="mt-4 px-4">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </div>
        ) : vibes.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {vibes.map((v) => (
              <Link
                key={v.id}
                href={`/vibes/${v.id}`}
                className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow-sm)] transition-all hover:shadow-[var(--shadow-md)]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{v.emoji || "🔥"}</span>
                  <span className="flex items-center gap-1 text-[11px] font-bold text-coral">
                    <span className="size-1.5 animate-pulse rounded-full bg-coral" /> live
                  </span>
                </div>
                <p className="line-clamp-2 text-sm font-semibold leading-tight text-ink">{v.title}</p>
                <p className="text-xs text-ink-faint">{v.participantCount} vibing</p>
                {v.host && (
                  <div className="flex items-center gap-2 border-t border-line pt-2 mt-1">
                    <Avatar name={v.host.name} seed={v.host.avatarSeed} size={24} />
                    <p className="truncate text-xs text-ink-soft">{v.host.name}</p>
                  </div>
                )}
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No live vibes yet"
            hint="Be the first to start a vibe!"
            action={<Link href="/create/vibe"><Button>Create one</Button></Link>}
          />
        )}
      </div>
    </div>
  );
}
