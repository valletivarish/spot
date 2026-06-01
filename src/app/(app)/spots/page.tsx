"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { List, Map as MapIcon, SlidersHorizontal, Venus, Megaphone, MapPin } from "lucide-react";
import { fetcher } from "@/lib/client";
import { useApp, useFlag } from "@/components/app/AppContext";
import { useLocation } from "@/components/app/LocationContext";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { NEIGHBORHOODS } from "@/lib/geo";
import type { ActivityDTO } from "@/lib/dto";
import { AppHeader } from "@/components/app/AppHeader";
import { ActivityCard } from "@/components/ActivityCard";
import { MapView } from "@/components/MapView";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { cn } from "@/lib/utils";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);
const TIMES = [
  { id: "today", label: "Today" },
  { id: "weekend", label: "Weekend" },
  { id: "week", label: "This week" },
  { id: "any", label: "Anytime" },
] as const;

export default function SpotsPage() {
  const { user } = useApp();
  const { loc } = useLocation();
  const mapEnabled = useFlag("spots.map");
  const womenFlag = useFlag("safety.womenOnly");
  const promotedOn = useFlag("ads.promotedSpots");
  const bizOn = useFlag("biz.profiles");

  const [view, setView] = useState<"list" | "map">("list");
  const [cat, setCat] = useState<string | null>(null);
  const [time, setTime] = useState<(typeof TIMES)[number]["id"]>("week");
  const [women, setWomen] = useState(false);
  const [sort, setSort] = useState<"soonest" | "nearest" | "popular">("soonest");
  const [radius, setRadius] = useState(25); // km; 0 = anywhere

  const qs = new URLSearchParams();
  qs.set("time", time);
  qs.set("sort", sort);
  if (cat) qs.set("category", cat);
  if (women) qs.set("womenOnly", "true");
  if (radius) qs.set("radius", String(radius));
  if (loc?.lng) { qs.set("lng", String(loc.lng)); qs.set("lat", String(loc.lat)); }
  const { data } = useSWR<{ activities: ActivityDTO[] }>(`/api/activities?${qs}`, fetcher);
  const activities = data?.activities;

  const center = (loc?.lng
    ? [loc.lng, loc.lat]
    : NEIGHBORHOODS.find((n) => n.name === user?.neighborhood)?.center) as [number, number] | undefined;

  return (
    <div className="flex h-[calc(100dvh-0px)] flex-col">
      <AppHeader title="Spots" subtitle={`Near ${loc?.area || loc?.city || user?.neighborhood || "you"}`} />

      {/* Category chips */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-2.5">
        <Chip active={!cat} onClick={() => setCat(null)}>All</Chip>
        {DEFAULT_CATEGORIES.map((c) => (
          <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
            <span className="inline-flex items-center gap-1.5"><CategoryIcon id={c.id} size={14} />{c.label}</span>
          </Chip>
        ))}
      </div>

      {/* Filter row */}
      <div className="flex items-center gap-2 px-4 pb-2">
        <div className="no-scrollbar -mx-1 flex flex-1 items-center gap-2 overflow-x-auto px-1">
          <SegmentedControl options={TIMES.map((t) => ({ id: t.id, label: t.label }))} value={time} onChange={(v) => setTime(v as typeof time)} />
          {womenFlag && (
            <button onClick={() => setWomen((w) => !w)}
              className={cn("flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold", women ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
              <Venus size={14} /> Women
            </button>
          )}
          <button onClick={() => setRadius((r) => (r === 5 ? 10 : r === 10 ? 25 : r === 25 ? 50 : r === 50 ? 0 : 5))}
            className="flex shrink-0 items-center gap-1 rounded-full border border-line-strong px-3 py-1.5 text-sm font-semibold text-ink-soft">
            <MapPin size={14} className="text-coral" /> {radius ? `${radius} km` : "Anywhere"}
          </button>
          <button onClick={() => setSort((s) => (s === "soonest" ? "nearest" : s === "nearest" ? "popular" : "soonest"))}
            className="flex shrink-0 items-center gap-1 rounded-full border border-line-strong px-3 py-1.5 text-sm font-semibold text-ink-soft">
            <SlidersHorizontal size={14} /> {sort}
          </button>
        </div>
        {mapEnabled && (
          <div className="flex shrink-0 overflow-hidden rounded-full border border-line-strong">
            <button onClick={() => setView("list")} className={cn("grid size-9 place-items-center", view === "list" ? "bg-ink text-paper" : "text-ink-soft")}><List size={16} /></button>
            <button onClick={() => setView("map")} className={cn("grid size-9 place-items-center", view === "map" ? "bg-ink text-paper" : "text-ink-soft")}><MapIcon size={16} /></button>
          </div>
        )}
      </div>

      {/* Content */}
      {view === "map" && mapEnabled ? (
        <div className="relative flex-1">
          {activities && <MapView activities={activities} center={center} />}
          <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-ink/80 px-3 py-1.5 text-xs font-semibold text-paper">
            {activities?.length ?? 0} spots nearby
          </div>
        </div>
      ) : (
        <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-28 pt-1">
          {!data ? (
            [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full" />)
          ) : activities && activities.length ? (
            <>
              {bizOn && (
                <Link href="/business" className="flex items-center gap-2 rounded-2xl border border-dashed border-coral/40 bg-coral-soft/40 px-4 py-3 text-sm font-semibold text-coral-ink">
                  <Megaphone size={16} /> Discover local spots &amp; offers near you
                </Link>
              )}
              {promotedOn && (
                <div>
                  <p className="mb-1 px-1 text-[11px] font-bold uppercase tracking-widest text-ink-faint">Promoted</p>
                  <ActivityCard activity={{ ...activities[0], sponsoredBy: "demo" }} category={catOf(activities[0].category)} />
                </div>
              )}
              {activities.map((a, i) => <ActivityCard key={a.id} activity={a} category={catOf(a.category)} index={i} />)}
            </>
          ) : (
            <EmptyState title="Nothing here yet" hint="Try a wider time window — or be the one who starts something."
              action={<Link href="/create/spot"><Button>Create a Spot</Button></Link>} />
          )}
        </div>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={cn("shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors",
        active ? "border-coral bg-coral text-white" : "border-line-strong text-ink-soft")}>
      {children}
    </button>
  );
}
