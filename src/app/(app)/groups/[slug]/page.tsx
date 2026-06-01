"use client";

import { useParams } from "next/navigation";
import useSWR from "swr";
import { useState } from "react";
import { fetcher, apiPost } from "@/lib/client";
import { useApp } from "@/components/app/AppContext";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import type { GroupDTO, ActivityDTO } from "@/lib/dto";
import { AppHeader } from "@/components/app/AppHeader";
import { ActivityCard } from "@/components/ActivityCard";
import Link from "next/link";
import { Avatar, AvatarStack } from "@/components/ui/Avatar";
import { FollowButton } from "@/components/FollowButton";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { CategoryCover } from "@/components/ui/CategoryCover";
import { Tag } from "@/components/ui/Tag";
import { ShareSheet } from "@/components/ShareSheet";
import { Share2, Award } from "lucide-react";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);

export default function GroupDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useApp();
  const [isJoining, setIsJoining] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const { data, isLoading, mutate } = useSWR<{
    group: GroupDTO;
    activities: ActivityDTO[];
  }>(`/api/groups/${slug}`, fetcher);

  const group = data?.group;
  const activities = data?.activities ?? [];
  const category = group ? catOf(group.category) : undefined;

  const handleJoinToggle = async () => {
    if (!group || !user) return;
    setIsJoining(true);
    try {
      await apiPost(`/api/groups/${slug}/join`);
      mutate();
    } catch (err) {
      console.error("Failed to toggle group membership:", err);
    } finally {
      setIsJoining(false);
    }
  };

  if (isLoading) {
    return (
      <div>
        <AppHeader />
        <div className="px-4 py-4 space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-1/2" />
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div>
        <AppHeader />
        <div className="px-4 py-8">
          <EmptyState title="Group not found" hint="This group doesn't exist" />
        </div>
      </div>
    );
  }

  const color = category?.color ?? "#0E9E6E";
  const emoji = category?.emoji ?? "";
  const days = group.recurringDays?.length
    ? group.recurringDays.map((d) => d[0].toUpperCase() + d.slice(1)).join(" · ")
    : null;
  const members = group.members ?? [];
  const meFounding = members.find((m) => m.user.id === user?.id)?.founding;

  return (
    <div>
      <AppHeader />

      {/* Category cover */}
      <CategoryCover
        color={color}
        emoji={emoji}
        id={group.category}
        className="h-28 w-full rounded-none"
      />

      {/* Header section */}
      <div className="px-4 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-2xl font-bold text-ink">
              {group.name}
            </h1>
            <p className="mt-1 text-sm text-ink-soft">{group.neighborhood}</p>
            {days && (
              <p className="mt-1 text-xs text-ink-faint">
                {days}
                {group.recurringTime && ` at ${group.recurringTime}`}
              </p>
            )}
          </div>
          {group.womenOnly && <Tag tone="coral">women</Tag>}
        </div>

        {/* Description */}
        {group.description && (
          <p className="mt-3 text-sm text-ink leading-relaxed">
            {group.description}
          </p>
        )}

        {/* Join + invite */}
        {user && (
          <div className="mt-4 flex gap-2">
            <Button
              variant={group.isMember ? "secondary" : "primary"}
              size="md"
              className="flex-1"
              disabled={isJoining}
              onClick={handleJoinToggle}
            >
              {group.isMember ? "Leave group" : "Join group"}
            </Button>
            <Button variant="secondary" size="md" onClick={() => setShareOpen(true)}>
              <Share2 size={16} /> Invite
            </Button>
          </div>
        )}

        {group.isMember && meFounding && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-amber-soft px-4 py-2.5 text-sm font-bold text-[#9a5a16] dark:text-amber">
            <Award size={16} /> You&apos;re a founding member
          </div>
        )}
      </div>

      {/* Members section */}
      {members.length > 0 && (
        <section className="mt-6 border-t border-line px-4 py-4">
          <h2 className="mb-3 font-display text-base font-bold text-ink">
            Members ({group.memberCount})
          </h2>
          {members.slice(0, 4).length > 0 && (
            <div className="mb-3 flex items-center gap-2">
              <AvatarStack
                people={members
                  .slice(0, 4)
                  .map((m) => ({
                    name: m.user.name,
                    seed: m.user.avatarSeed,
                  }))}
                size={32}
              />
              {members.length > 4 && (
                <span className="text-xs font-semibold text-ink-soft">
                  +{members.length - 4} more
                </span>
              )}
            </div>
          )}
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {members.map((m) => (
              <div key={m.user.id} className="flex items-center justify-between">
                <Link href={`/u/${m.user.username}`} className="flex min-w-0 items-center gap-2">
                  <Avatar name={m.user.name} seed={m.user.avatarSeed} size={32} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{m.user.name}</p>
                    {m.attendance > 0 && (
                      <p className="text-xs text-ink-faint">{m.attendance} attended</p>
                    )}
                  </div>
                </Link>
                <div className="flex shrink-0 items-center gap-1.5">
                  {m.founding && <Tag tone="amber">Founding</Tag>}
                  {m.role === "admin" && <Tag tone="green">Admin</Tag>}
                  {m.user.id !== user?.id && <FollowButton userId={m.user.id} username={m.user.username} size="sm" />}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming activities section */}
      <section className="mt-6 border-t border-line px-4 py-4">
        <h2 className="mb-3 font-display text-base font-bold text-ink">
          Upcoming
        </h2>
        {activities.length > 0 ? (
          <div className="space-y-3">
            {activities.map((a) => (
              <ActivityCard
                key={a.id}
                activity={a}
                category={catOf(a.category)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No upcoming events"
            hint="Activities coming soon"
          />
        )}
      </section>

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={group.name}
        message={`Join "${group.name}" on Spot — ${group.neighborhood}${days ? `, ${days}` : ""}. ${group.memberCount} members already in`}
        url={typeof window !== "undefined" ? window.location.href : ""}
      />

      {/* Spacing for bottom nav */}
      <div className="h-24" />
    </div>
  );
}
