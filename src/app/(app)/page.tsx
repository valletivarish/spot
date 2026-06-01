"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ChevronRight, Repeat, Flame, MapPin, Users, Store } from "lucide-react";
import { fetcher } from "@/lib/client";
import { useApp, useFlag } from "@/components/app/AppContext";
import { useLocation } from "@/components/app/LocationContext";
import { DEFAULT_CATEGORIES, COPY } from "@/lib/config";
import type { ActivityDTO, VibeDTO, PostDTO } from "@/lib/dto";
import { Tutorial } from "@/components/app/Tutorial";
import { AppHeader } from "@/components/app/AppHeader";
import { ActivationCard } from "@/components/app/ActivationCard";
import { ActivityCard } from "@/components/ActivityCard";
import { PostCard } from "@/components/PostCard";
import { VibeRail } from "@/components/VibeRail";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);
const greeting = () => {
  const h = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date())) % 24;
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function Home() {
  const { user } = useApp();
  const { loc } = useLocation();
  const bizOn = useFlag("biz.profiles");
  const [scope, setScope] = useState<"nearby" | "following" | "latest">("nearby");

  const geoQ = loc?.lng ? `&lng=${loc.lng}&lat=${loc.lat}` : "";
  // nearest-first so what's closest floats to the top (near + far both visible)
  const { data: actData } = useSWR<{ activities: ActivityDTO[] }>(`/api/activities?time=week&sort=nearest&radius=50${geoQ}`, fetcher);
  const { data: vibeData } = useSWR<{ vibes: VibeDTO[] }>("/api/vibes", fetcher);
  const { data: postData } = useSWR<{ posts: PostDTO[] }>(`/api/posts?scope=${scope}`, fetcher);
  const { data: usualData } = useSWR<{ activities: ActivityDTO[] }>("/api/me/usual", fetcher);

  const usual = usualData?.activities ?? [];
  const activities = actData?.activities?.slice(0, 4);
  const vibes = vibeData?.vibes?.slice(0, 8) ?? [];
  const posts = postData?.posts;

  return (
    <div>
      <Tutorial />
      <AppHeader />

      <div className="px-4 pt-4">
        <h1 className="font-display text-2xl font-extrabold leading-tight text-ink">
          {greeting()}, {user?.name?.split(" ")[0] ?? "there"}
        </h1>
        <p className="text-sm text-ink-soft">Here&apos;s what&apos;s happening around {loc?.area || loc?.city || user?.neighborhood || "you"}.</p>
        {!!user?.streak && user.streak > 1 && (
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-soft px-2.5 py-1 text-xs font-bold text-[#9a5a16] dark:text-amber">
            <Flame size={13} />{user.streak}-week streak — keep it alive
          </span>
        )}
      </div>

      {/* Mode row — distinct "verticals" (Swiggy-style): short-term Plans/Communities vs long-term Local */}
      <div className="flex gap-2.5 px-4 pt-3.5">
        <ModeTile href="/spots" icon={MapPin} label="Plans" sub="Activities near you" tint="bg-coral-soft text-coral-ink" />
        <ModeTile href="/groups" icon={Users} label="Communities" sub="Weekly crews" tint="bg-green-soft text-green-ink" />
        {bizOn && <ModeTile href="/business" icon={Store} label="Local" sub="Spots & offers" tint="bg-dusk-soft text-dusk" />}
      </div>

      <ActivationCard />

      {usual.length > 0 && (
        <section className="px-4 pt-4">
          <div className="mb-2 flex items-center gap-1.5">
            <Repeat size={15} className="text-dusk" />
            <h2 className="font-display text-base font-bold text-ink">Your usual</h2>
            <span className="text-xs text-ink-soft">— your groups meet soon</span>
          </div>
          <div className="space-y-3">
            {usual.map((a, i) => <ActivityCard key={a.id} activity={a} category={catOf(a.category)} index={i} />)}
          </div>
        </section>
      )}

      <section className="px-4 pt-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-ink">Happening near you</h2>
          <Link href="/spots" className="flex items-center text-sm font-semibold text-coral">
            See all <ChevronRight size={16} />
          </Link>
        </div>
        {!actData ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
        ) : activities && activities.length ? (
          <div className="space-y-3">
            {activities.map((a, i) => <ActivityCard key={a.id} activity={a} category={catOf(a.category)} index={i} />)}
          </div>
        ) : (
          <EmptyState title="Quiet around here… for now" hint={COPY.empty.spots}
            action={<Link href="/create/spot"><Button>Create a Spot</Button></Link>} />
        )}
      </section>

      <VibeRail vibes={vibes} />

      {/* Social feed — clearly its own zone, separate from Plans */}
      <section className="mt-4 border-t-[6px] border-line/70 pt-3">
        <div className="flex items-center justify-between px-4">
          <h2 className="font-display text-base font-bold text-ink">From your neighborhood</h2>
        </div>
        <div className="mt-2 px-4">
          <SegmentedControl
            options={[{ id: "nearby", label: "Nearby" }, { id: "following", label: "Following" }, { id: "latest", label: "Latest" }]}
            value={scope} onChange={setScope}
          />
        </div>
        <div className="mt-2">
          {!postData ? (
            <div className="space-y-4 px-4 py-3">{[0, 1].map((i) => <Skeleton key={i} className="h-32 w-full" />)}</div>
          ) : posts && posts.length ? (
            posts.map((p) => <PostCard key={p.id} post={p} />)
          ) : (
            <EmptyState
              title={scope === "following" ? "Your following feed is quiet" : "No posts yet"}
              hint={scope === "following" ? "Follow people near you and their posts land here." : COPY.empty.homeNearby}
              action={scope === "following" ? <Link href="/people"><Button>Find people</Button></Link> : undefined}
            />
          )}
        </div>
      </section>
    </div>
  );
}

function ModeTile({
  href, icon: Icon, label, sub, tint,
}: {
  href: string;
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  sub: string;
  tint: string;
}) {
  return (
    <Link href={href} className="flex flex-1 flex-col gap-1.5 rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow-md)]">
      <span className={cn("grid size-9 place-items-center rounded-xl", tint)}><Icon size={19} /></span>
      <span className="font-display text-sm font-bold leading-none text-ink">{label}</span>
      <span className="text-[11px] leading-tight text-ink-faint">{sub}</span>
    </Link>
  );
}
