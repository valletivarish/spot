"use client";

import { useParams } from "next/navigation";
import { MapPin, MoreVertical, Flag, Ban, Star } from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { AppHeader } from "@/components/app/AppHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Tag } from "@/components/ui/Tag";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { FollowButton } from "@/components/FollowButton";
import { WaveButton } from "@/components/WaveButton";
import { ActivityCard } from "@/components/ActivityCard";
import { GroupCard } from "@/components/GroupCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { apiPost, fetcher } from "@/lib/client";
import useSWR from "swr";
import { useState } from "react";
import type { UserDTO, ActivityDTO, GroupDTO } from "@/lib/dto";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);

export default function UserProfilePage() {
  const params = useParams();
  const username = params.username as string;
  const { user: currentUser } = useApp();
  const [showMenu, setShowMenu] = useState(false);
  const [showReportPrompt, setShowReportPrompt] = useState(false);
  const [reportReason, setReportReason] = useState<string | null>(null);
  const [toast, setToast] = useState<string>("");

  const { data: profileData, isLoading } = useSWR<{
    user: UserDTO;
    wave?: "none" | "sent" | "received" | "connected";
    dmChatId?: string;
    activities: ActivityDTO[];
    groups: GroupDTO[];
  }>(`/api/users/${username}`, fetcher, { onError: () => null });

  const handleReport = async (reason: string) => {
    if (!profileData?.user) return;
    try {
      await apiPost("/api/reports", {
        targetType: "user",
        targetId: profileData.user.id,
        reason,
      });
      setToast("Report submitted");
      setReportReason(null);
      setShowReportPrompt(false);
      setTimeout(() => setToast(""), 3000);
    } catch (err) {
      setToast("Report failed");
      setTimeout(() => setToast(""), 3000);
    }
  };

  const handleBlock = async () => {
    if (!profileData?.user) return;
    try {
      await apiPost("/api/blocks", {
        blockedId: profileData.user.id,
      });
      setToast("User blocked");
      setShowMenu(false);
      setTimeout(() => setToast(""), 3000);
    } catch (err) {
      setToast("Block failed");
      setTimeout(() => setToast(""), 3000);
    }
  };

  if (isLoading) {
    return (
      <div>
        <AppHeader />
        <div className="px-4 pt-4">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="mt-4 h-28 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!profileData?.user) {
    return (
      <div>
        <AppHeader />
        <div className="flex items-center justify-center pt-12">
          <EmptyState title="User not found" hint="This user doesn't exist" />
        </div>
      </div>
    );
  }

  const user = profileData.user;
  const activities = profileData.activities || [];
  const groups = profileData.groups || [];

  return (
    <div>
      <AppHeader title={user.name} />

      {/* Profile Header Card */}
      <div className="px-4 pt-4">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-sm)]">
          <div className="flex items-start justify-between">
            <div className="flex flex-col items-center gap-3 flex-1">
              <Avatar
                name={user.name}
                seed={user.avatarSeed}
                size={72}
                verified={user.verification !== "none"}
              />
              <div className="text-center">
                <h1 className="font-display text-2xl font-bold text-ink">{user.name}</h1>
                <p className="text-sm text-ink-soft">@{user.username}</p>
                {user.neighborhood && (
                  <div className="mt-1 flex items-center justify-center gap-1 text-xs text-ink-soft">
                    <MapPin size={14} />
                    {user.neighborhood}
                  </div>
                )}
              </div>

              {/* Stats Row */}
              <div className="mt-3 grid w-full grid-cols-4 gap-2">
                <div className="text-center">
                  <div className="text-sm font-bold text-ink">{user.attended}</div>
                  <div className="text-xs text-ink-soft">Attended</div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-bold text-ink">{user.organized}</div>
                  <div className="text-xs text-ink-soft">Hosted</div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-bold text-ink"><Star size={13} className="mb-0.5 inline text-amber" fill="currentColor" /> {user.hostRating}</div>
                  <div className="text-xs text-ink-soft">Rating</div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-bold text-ink">{user.streak}</div>
                  <div className="text-xs text-ink-soft">Streak</div>
                </div>
              </div>

              {/* Badges */}
              {user.badges && user.badges.length > 0 && (
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {user.badges.map((badge) => (
                    <Tag key={badge} tone="coral">
                      {badge}
                    </Tag>
                  ))}
                </div>
              )}

              {/* Interests */}
              {user.interests && user.interests.length > 0 && (
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {user.interests.map((interestId) => {
                    const cat = catOf(interestId);
                    return cat ? (
                      <Tag key={interestId} tone="default">
                        <span className="inline-flex items-center gap-1"><CategoryIcon id={interestId} size={12} /> {cat.label}</span>
                      </Tag>
                    ) : null;
                  })}
                </div>
              )}

              {currentUser?.username !== user.username && (
                <div className="mt-4 flex items-center gap-2">
                  <FollowButton userId={user.id} username={user.username} initial={user.isFollowing} />
                  <WaveButton userId={user.id} initial={profileData?.wave ?? "none"} chatId={profileData?.dmChatId} />
                </div>
              )}
            </div>

            {/* Menu Button */}
            {currentUser && currentUser.id !== user.id && (
              <div className="relative">
                <button
                  onClick={() => setShowMenu(!showMenu)}
                  className="rounded-full p-2 hover:bg-surface-2"
                >
                  <MoreVertical size={20} className="text-ink-soft" />
                </button>

                {/* Dropdown Menu */}
                {showMenu && (
                  <div className="absolute right-0 top-full mt-1 rounded-lg border border-line bg-surface shadow-[var(--shadow-md)]">
                    <button
                      onClick={() => setShowReportPrompt(true)}
                      className="flex w-full items-center gap-2 px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-2 rounded-t-lg"
                    >
                      <Flag size={16} />
                      Report
                    </button>
                    <button
                      onClick={handleBlock}
                      className="flex w-full items-center gap-2 px-4 py-2 text-sm font-semibold text-coral hover:bg-surface-2 rounded-b-lg"
                    >
                      <Ban size={16} />
                      Block
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Report Prompt */}
      {showReportPrompt && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/30">
          <div className="w-full rounded-t-2xl border-t border-line bg-surface p-4">
            <h3 className="mb-3 font-display text-base font-bold text-ink">Report this user</h3>
            <div className="space-y-2">
              {["Spam", "Harassment", "Fake", "Other"].map((reason) => (
                <button
                  key={reason}
                  onClick={() => handleReport(reason)}
                  className="w-full rounded-lg bg-surface-2 px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-2/80"
                >
                  {reason}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowReportPrompt(false)}
              className="mt-3 w-full rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-paper"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Hosting Section */}
      <section className="mt-4 px-4">
        <h2 className="mb-3 font-display text-base font-bold text-ink">Hosting</h2>
        {activities.length ? (
          <div className="space-y-3">
            {activities.map((a) => (
              <ActivityCard key={a.id} activity={a} category={catOf(a.category)} />
            ))}
          </div>
        ) : (
          <EmptyState title="No hosted events" hint="This user hasn't hosted any events yet" />
        )}
      </section>

      {/* Groups Section */}
      {groups.length > 0 && (
        <section className="mt-4 px-4 pb-4">
          <h2 className="mb-3 font-display text-base font-bold text-ink">Groups</h2>
          <div className="space-y-3">
            {groups.map((g) => (
              <GroupCard key={g.id} group={g} />
            ))}
          </div>
        </section>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-28 left-4 right-4 rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-paper">
          {toast}
        </div>
      )}
    </div>
  );
}
