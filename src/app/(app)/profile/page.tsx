"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { MapPin, Moon, Sun, LogOut, Sparkles, ChevronRight, Star, Store, SlidersHorizontal, Heart } from "lucide-react";
import { useApp, useFlag } from "@/components/app/AppContext";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { AppHeader } from "@/components/app/AppHeader";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { ActivityCard } from "@/components/ActivityCard";
import { MetRail } from "@/components/MetRail";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { apiPost, fetcher } from "@/lib/client";
import useSWR from "swr";
import { useState } from "react";
import type { ActivityDTO } from "@/lib/dto";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);

export default function ProfilePage() {
  const { user } = useApp();
  const router = useRouter();
  const [isDark, setIsDark] = useState(() => typeof document !== "undefined" && document.documentElement.classList.contains("dark"));
  const bizOn = useFlag("biz.profiles");
  const isFounder = !!user?.roles?.includes("founder");

  if (!user) return null;

  const { data: profileData } = useSWR<{ activities: ActivityDTO[] }>(
    `/api/users/${user.username}`,
    fetcher
  );

  const handleToggleTheme = () => {
    const html = document.documentElement;
    const nextDark = !isDark;
    setIsDark(nextDark);

    if (nextDark) {
      html.classList.add("dark");
      localStorage.setItem("spot-theme", "dark");
    } else {
      html.classList.remove("dark");
      localStorage.setItem("spot-theme", "light");
    }
  };

  const handleLogout = async () => {
    try {
      await apiPost("/api/auth/logout");
      router.push("/onboarding");
      router.refresh();
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const activities = profileData?.activities || [];

  return (
    <div>
      <AppHeader title="Profile" />

      {/* Profile Header Card */}
      <div className="px-4 pt-4">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-sm)]">
          <div className="flex flex-col items-center gap-3">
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
          </div>
        </div>
      </div>

      <Link href="/wrapped" className="mx-4 mt-4 flex items-center gap-3 rounded-2xl border border-dusk/30 bg-dusk-soft/60 p-4">
        <span className="grid size-10 place-items-center rounded-full bg-ink text-paper"><Sparkles size={18} /></span>
        <div className="flex-1">
          <p className="font-display font-bold text-ink">Your Spot Wrapped</p>
          <p className="text-xs text-ink-soft">Your year in activities, relive &amp; share it</p>
        </div>
        <ChevronRight size={18} className="text-ink-faint" />
      </Link>

      {/* Switch into Dating mode (same account + people graph) */}
      <button onClick={async () => { try { await apiPost("/api/me/mode", { mode: "dating" }); } finally { router.push("/dating"); } }}
        className="press mx-4 mt-4 flex w-[calc(100%-2rem)] items-center gap-3 rounded-2xl border border-rose/30 bg-rose/10 px-4 py-3.5 text-left">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-rose text-white"><Heart size={17} fill="currentColor" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-ink">Try Dating mode</p>
          <p className="text-xs text-ink-soft">Same you, a different vibe. Meet people one-to-one.</p>
        </div>
        <ChevronRight size={18} className="shrink-0 text-ink-faint" />
      </button>

      {/* Discover & tools */}
      <div className="mx-4 mt-4 overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-sm)]">
        <Link href="/business" className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-2">
          <span className="grid size-9 place-items-center rounded-full bg-coral-soft text-coral"><Store size={17} /></span>
          <div className="flex-1">
            <p className="text-sm font-bold text-ink">Local businesses &amp; offers</p>
            <p className="text-xs text-ink-soft">{bizOn ? "Venues, gyms & cafés near you" : "Coming soon in your area"}</p>
          </div>
          <ChevronRight size={18} className="text-ink-faint" />
        </Link>
        {isFounder && (
          <Link href="/founder" className="flex items-center gap-3 border-t border-line px-4 py-3.5 hover:bg-surface-2">
            <span className="grid size-9 place-items-center rounded-full bg-ink text-paper"><SlidersHorizontal size={17} /></span>
            <div className="flex-1">
              <p className="text-sm font-bold text-ink">Founder console</p>
              <p className="text-xs text-ink-soft">Feature flags, config &amp; the long-term vision, flip live, no deploy</p>
            </div>
            <ChevronRight size={18} className="text-ink-faint" />
          </Link>
        )}
      </div>

      {/* Settings Card */}
      <div className="mx-4 mt-4 rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-sm)]">
        <h2 className="mb-3 font-display text-sm font-bold text-ink">Settings</h2>
        <div className="space-y-2">
          <button
            onClick={handleToggleTheme}
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 hover:bg-surface-2"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-ink">
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
              Theme
            </span>
            <span className="text-xs text-ink-soft">{isDark ? "Dark" : "Light"}</span>
          </button>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 hover:bg-surface-2"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-ink">
              <LogOut size={18} />
              Logout
            </span>
          </button>
        </div>
      </div>

      {/* People you've met (co-attendance graph) */}
      <MetRail />

      {/* Hosting Section */}
      <section className="mt-4 px-4 pb-4">
        <h2 className="mb-3 font-display text-base font-bold text-ink">Hosting</h2>
        {!profileData ? (
          <div className="space-y-3">{[0, 1].map((i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
        ) : activities.length ? (
          <div className="space-y-3">
            {activities.map((a) => (
              <ActivityCard key={a.id} activity={a} category={catOf(a.category)} />
            ))}
          </div>
        ) : (
          <EmptyState title="No hosted events" hint="Start organizing to build your hosting rating" />
        )}
      </section>
    </div>
  );
}
