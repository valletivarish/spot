"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { motion, AnimatePresence } from "framer-motion";
import { List, Map as MapIcon, SlidersHorizontal, Venus, UserPlus } from "lucide-react";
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

  const [view, setView] = useState<"list" | "map">("list");
  const [cat, setCat] = useState<string | null>(null);
  const [time, setTime] = useState<(typeof TIMES)[number]["id"]>("week");
  const [women, setWomen] = useState(false);
  const [meet, setMeet] = useState(false); // welcoming plans: open to all + spots left
  const [sort, setSort] = useState<"soonest" | "nearest" | "popular">("nearest");
  const [showFilters, setShowFilters] = useState(false);
  const [radius, setRadius] = useState(50); // km; 0 = anywhere, nearest-first, near→far

  const qs = new URLSearchParams();
  qs.set("time", time);
  qs.set("sort", sort);
  if (cat) qs.set("category", cat);
  if (women) qs.set("womenOnly", "true");
  if (radius) qs.set("radius", String(radius));
  if (loc?.lng) { qs.set("lng", String(loc.lng)); qs.set("lat", String(loc.lat)); }
  const { data } = useSWR<{ activities: ActivityDTO[] }>(`/api/activities?${qs}`, fetcher);
  // "Meet people" = welcoming plans anyone can join right now (open access + spots left).
  const activities = meet ? data?.activities?.filter((a) => a.access === "public" && a.spotsLeft > 0) : data?.activities;

  const center = (loc?.lng
    ? [loc.lng, loc.lat]
    : NEIGHBORHOODS.find((n) => n.name === user?.neighborhood)?.center) as [number, number] | undefined;

  return (
    <div className="flex h-[calc(100dvh-0px)] flex-col">
      <AppHeader title="Plans" subtitle="Real-world plans to join near you, games, trips, movies & more." />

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
        <div className="no-scrollbar -mx-1 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-1">
          <SegmentedControl options={TIMES.map((t) => ({ id: t.id, label: t.label }))} value={time} onChange={(v) => setTime(v as typeof time)} />
          <button onClick={() => setMeet((m) => !m)}
            className={cn("flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold", meet ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
            <UserPlus size={14} /> Meet people
          </button>
          {(() => {
            const activeCount = (women ? 1 : 0) + (radius !== 50 ? 1 : 0) + (sort !== "nearest" ? 1 : 0);
            return (
              <button onClick={() => setShowFilters(true)}
                className={cn("flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold", activeCount ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
                <SlidersHorizontal size={14} /> Filters{activeCount ? ` · ${activeCount}` : ""}
              </button>
            );
          })()}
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
            activities.map((a, i) => <ActivityCard key={a.id} activity={a} category={catOf(a.category)} index={i} />)
          ) : (
            <EmptyState
              title={meet ? "Nothing open this minute" : "Quiet around here right now"}
              hint={meet
                ? "No plans open to jump into this second. Start one and watch people join."
                : "No plans match your filters yet. Widen the window, or be the one who starts the weekend."}
              action={<Link href="/create/spot"><Button size="lg">Start a plan</Button></Link>}
              secondary={(time !== "any" || cat || meet) ? (
                <button onClick={() => { setTime("any"); setCat(null); setMeet(false); }} className="press text-sm font-bold text-coral-ink">
                  See plans anytime
                </button>
              ) : undefined}
            />
          )}
        </div>
      )}

      {/* Filters sheet, the rest of the filters tucked away so the bar stays calm */}
      <AnimatePresence>
        {showFilters && (
          <motion.div className="fixed inset-0 z-50 flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button aria-label="Close" className="absolute inset-0 bg-black/55" onClick={() => setShowFilters(false)} />
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 480, damping: 38 }}
              className="relative z-10 w-full max-w-[480px] rounded-t-3xl border-t border-line bg-paper p-5 pb-8 safe-bottom">
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong" />
              <h2 className="mb-4 font-display text-lg font-extrabold text-ink">Filters</h2>

              {womenFlag && (
                <div className="mb-5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm font-bold text-ink"><Venus size={15} className="text-coral" /> Women only</span>
                  <button onClick={() => setWomen((w) => !w)} aria-pressed={women}
                    className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", women ? "bg-coral" : "bg-line-strong")}>
                    <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", women ? "left-[22px]" : "left-0.5")} />
                  </button>
                </div>
              )}

              <p className="mb-2 text-sm font-bold text-ink">Distance</p>
              <div className="mb-5 flex flex-wrap gap-2">
                {[5, 10, 25, 50, 0].map((r) => (
                  <SheetChip key={r} active={radius === r} onClick={() => setRadius(r)}>{r ? `${r} km` : "Anywhere"}</SheetChip>
                ))}
              </div>

              <p className="mb-2 text-sm font-bold text-ink">Sort by</p>
              <div className="mb-6 flex flex-wrap gap-2">
                {([["nearest", "Nearest"], ["soonest", "Soonest"], ["popular", "Filling up"]] as const).map(([id, label]) => (
                  <SheetChip key={id} active={sort === id} onClick={() => setSort(id)}>{label}</SheetChip>
                ))}
              </div>

              <Button block size="lg" onClick={() => setShowFilters(false)}>Show plans</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={cn("press shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors",
        active ? "border-coral bg-coral text-white" : "border-line-strong text-ink-soft")}>
      {children}
    </button>
  );
}

function SheetChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={cn("press rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors",
        active ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>
      {children}
    </button>
  );
}
