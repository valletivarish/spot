"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { ChevronRight, Flame } from "lucide-react";
import { fetcher } from "@/lib/client";
import { useApp, useFlag } from "@/components/app/AppContext";
import { useLocation } from "@/components/app/LocationContext";
import { DEFAULT_CATEGORIES, COPY } from "@/lib/config";
import type { ActivityDTO, VibeDTO, PostDTO } from "@/lib/dto";
import { Tutorial } from "@/components/app/Tutorial";
import { AppHeader } from "@/components/app/AppHeader";
import { ActivationCard } from "@/components/app/ActivationCard";
import { PostCard } from "@/components/PostCard";
import { VibeRail } from "@/components/VibeRail";
import { NearbyOfferCard } from "@/components/NearbyOfferCard";
import { SponsoredCard } from "@/components/SponsoredCard";
import { PeopleRail } from "@/components/PeopleRail";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);
const greeting = () => {
  const h = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date())) % 24;
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function Home() {
  const { user } = useApp();
  const router = useRouter();
  // Dating-mode users land in their own interface by default.
  useEffect(() => { if (user?.mode === "dating") router.replace("/dating"); }, [user?.mode, router]);
  const { loc } = useLocation();
  const vibesOn = useFlag("vibes");
  const [scope, setScope] = useState<"nearby" | "following" | "latest">("nearby");

  const geoQ = loc?.lng ? `&lng=${loc.lng}&lat=${loc.lat}` : "";
  const { data: actData } = useSWR<{ activities: ActivityDTO[] }>(`/api/activities?time=week&sort=nearest&radius=50${geoQ}`, fetcher);
  const { data: vibeData } = useSWR<{ vibes: VibeDTO[] }>(vibesOn ? "/api/vibes" : null, fetcher);
  const { data: postData } = useSWR<{ posts: PostDTO[] }>(`/api/posts?scope=${scope}`, fetcher);

  const plans = actData?.activities?.slice(0, 8);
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
        <p className="text-sm text-ink-soft">What&apos;s happening around {loc?.area || loc?.city || user?.neighborhood || "you"}.</p>
        {!!user?.streak && user.streak > 1 && (
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-soft px-2.5 py-1 text-xs font-bold text-[#9a5a16] dark:text-amber">
            <Flame size={13} />{user.streak}-week streak, keep it alive
          </span>
        )}
      </div>

      <ActivationCard />

      <NearbyOfferCard />

      {/* Spot Ads sponsored placement (dark until ads.enabled) */}
      <SponsoredCard />

      {/* Plans near you, compact teaser into the Plans tab */}
      <section className="pt-4">
        <div className="mb-2 flex items-center justify-between px-4">
          <h2 className="font-display text-base font-bold text-ink">Plans near you</h2>
          <Link href="/spots" className="flex items-center text-sm font-semibold text-coral">See all <ChevronRight size={16} /></Link>
        </div>
        {!actData ? (
          <div className="flex gap-3 px-4">{[0, 1].map((i) => <Skeleton key={i} className="h-24 w-56 shrink-0" />)}</div>
        ) : plans && plans.length ? (
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-1">
            {plans.map((a) => {
              const c = catOf(a.category);
              return (
                <Link key={a.id} href={`/spots/${a.id}`} className="flex w-56 shrink-0 flex-col gap-2 rounded-2xl border border-line bg-surface p-3.5 shadow-[var(--shadow-sm)]">
                  <div className="flex items-center gap-2">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl text-white" style={{ background: c?.color ?? "#FF5A3C" }}><CategoryIcon id={a.category} size={18} /></span>
                    <span className="line-clamp-2 text-sm font-bold leading-tight text-ink">{a.title}</span>
                  </div>
                  <span className="line-clamp-1 text-xs text-ink-soft">{a.venueName ?? a.neighborhood}{a.distanceKm != null ? ` · ${a.distanceKm.toFixed(1)} km` : ""}</span>
                  <span className="text-[11px] font-bold text-coral">{a.spotsLeft > 0 ? `${a.spotsLeft} spots left` : "Full"}</span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="px-4">
            <EmptyState title="No plans nearby yet" hint={COPY.empty.spots}
              action={<Link href="/create/spot"><Button>Create a plan</Button></Link>} />
          </div>
        )}
      </section>

      {/* People near you - the meet-new-people nudge */}
      <PeopleRail />

      {vibesOn && <VibeRail vibes={vibes} />}

      {/* The public feed, people showing their activities & plans */}
      <section className="mt-4 border-t-[6px] border-line/70 pt-3">
        <div className="flex items-center justify-between px-4">
          <h2 className="font-display text-base font-bold text-ink">From your neighborhood</h2>
          <Link href="/create/post" className="text-sm font-semibold text-coral">Share</Link>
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
              title={scope === "following" ? "Your following feed is quiet" : "Nothing shared yet"}
              hint={scope === "following" ? "Follow people near you and their posts land here." : COPY.empty.homeNearby}
              action={scope === "following" ? <Link href="/people"><Button>Find people</Button></Link> : <Link href="/create/post"><Button>Share a plan</Button></Link>}
            />
          )}
        </div>
      </section>
    </div>
  );
}
