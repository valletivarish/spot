"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Search, X } from "lucide-react";
import { fetcher } from "@/lib/client";
import { useLocation } from "@/components/app/LocationContext";
import { AppHeader } from "@/components/app/AppHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Tag } from "@/components/ui/Tag";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { FollowButton } from "@/components/FollowButton";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import type { UserDTO } from "@/lib/dto";

type Person = UserDTO & { sharedInterests?: string[]; distanceKm?: number };
const catLabel = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id)?.label ?? id;

export default function PeoplePage() {
  const { loc } = useLocation();
  const [q, setQ] = useState("");
  const query = q.trim();
  const { data, isLoading } = useSWR<{ users: Person[] }>(
    `/api/users?q=${encodeURIComponent(query)}`,
    fetcher,
    { keepPreviousData: true }
  );
  const users = data?.users ?? [];

  return (
    <div className="pb-28">
      <AppHeader title="People" />

      <div className="sticky top-[57px] z-20 border-b border-line bg-paper px-4 py-2.5">
        <div className="flex items-center gap-2 rounded-2xl border border-line-strong bg-surface px-3.5 py-2.5 focus-within:border-coral">
          <Search size={18} className="shrink-0 text-ink-faint" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search people by name, @handle or interest"
            className="flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-faint"
          />
          {q && (
            <button onClick={() => setQ("")} aria-label="Clear" className="shrink-0 text-ink-faint">
              <X size={16} />
            </button>
          )}
        </div>
        <p className="mt-2 px-1 text-xs text-ink-faint">
          {query ? `Results for “${query}”` : `People near you who share your vibe`}
        </p>
      </div>

      <div className="space-y-2 px-4 pt-3">
        {isLoading && !data ? (
          [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[68px] w-full" />)
        ) : users.length ? (
          users.map((u) => (
            <Link
              key={u.id}
              href={`/u/${u.username}`}
              className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-3.5 py-3 transition-colors hover:bg-surface-2"
            >
              <Avatar name={u.name} seed={u.avatarSeed} size={46} verified={u.verification !== "none"} />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 font-display font-bold text-ink">{u.name}</p>
                <p className="line-clamp-1 text-xs text-ink-soft">
                  @{u.username}{u.neighborhood ? ` · ${u.neighborhood}` : ""}{u.distanceKm != null ? ` · ${u.distanceKm.toFixed(1)} km` : ""}
                </p>
                {/* the WHY: shared interests turn a stranger into "someone you'd click with" */}
                {u.sharedInterests && u.sharedInterests.length > 0 ? (
                  <p className="mt-1 line-clamp-1 text-xs font-semibold text-coral-ink">
                    Also into {u.sharedInterests.slice(0, 2).map(catLabel).join(", ")}
                  </p>
                ) : u.interests?.length > 0 ? (
                  <div className="mt-1 flex gap-1">
                    {u.interests.slice(0, 2).map((i) => <Tag key={i} tone="default">{catLabel(i)}</Tag>)}
                  </div>
                ) : null}
              </div>
              <FollowButton userId={u.id} username={u.username} initial={u.isFollowing} size="sm" />
            </Link>
          ))
        ) : (
          <EmptyState
            title={query ? "No one found" : "No people yet"}
            hint={query ? "Try a different name, handle or interest." : "Once people join near you, they'll show up here."}
          />
        )}
      </div>
    </div>
  );
}
