"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import useSWR from "swr";
import { useState } from "react";
import {
  ArrowLeft, MapPin, Clock, CalendarDays, Repeat, Venus, Users, Loader2,
  ChevronRight, Share2, Navigation, MessageCircle, Hourglass, Plus, Minus, CalendarPlus, Star,
} from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import type { ActivityDTO } from "@/lib/dto";
import { CategoryCover } from "@/components/ui/CategoryCover";
import { SpotsLeft } from "@/components/ui/SpotsLeft";
import { Avatar } from "@/components/ui/Avatar";
import { Tag } from "@/components/ui/Tag";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ActivityCard } from "@/components/ActivityCard";
import { MapView } from "@/components/MapView";
import { ShareSheet } from "@/components/ShareSheet";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { useApp } from "@/components/app/AppContext";
import { HostTools } from "@/components/HostTools";
import { formatDay, formatTimeRange, relativeTime } from "@/lib/utils";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);

export default function SpotDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useApp();
  const { data, mutate, isLoading } = useSWR<{ activity: ActivityDTO }>(`/api/activities/${id}`, fetcher);
  const [busy, setBusy] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const a = data?.activity;

  const { data: similar } = useSWR<{ activities: ActivityDTO[] }>(
    a ? `/api/activities?category=${a.category}&time=any&radius=50` : null,
    fetcher
  );

  async function rsvp(next: "in" | "out", plusOnes?: number) {
    setBusy(true);
    try {
      const r = await apiPost<{ activity: ActivityDTO }>(`/api/activities/${id}/rsvp`, { status: next, plusOnes });
      mutate(r, false);
    } catch { /* ignore */ } finally { setBusy(false); }
  }

  if (isLoading || !a) {
    return (
      <div className="p-4">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="mt-4 h-6 w-2/3" /><Skeleton className="mt-2 h-4 w-1/2" />
      </div>
    );
  }

  const cat = catOf(a.category);
  const day = formatDay(a.startAt);
  const status = a.myStatus;
  const full = a.spotsLeft === 0 && status !== "in";
  const hasGeo = a.lng != null && a.lat != null;
  const mapsUrl = hasGeo ? `https://www.google.com/maps/dir/?api=1&destination=${a.lat},${a.lng}` : null;
  const others = (similar?.activities ?? []).filter((x) => x.id !== a.id).slice(0, 3);

  return (
    <div className="pb-10">
      <div className="relative">
        <CategoryCover color={cat?.color ?? "#FF5A3C"} emoji={cat?.emoji ?? ""} id={a.category} className="h-44 w-full" rounded="rounded-none" />
        <button onClick={() => router.back()} className="absolute left-3 top-3 grid size-10 place-items-center rounded-full bg-paper/80 text-ink backdrop-blur">
          <ArrowLeft size={20} />
        </button>
        <button onClick={() => setShareOpen(true)} className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-paper/80 text-ink backdrop-blur">
          <Share2 size={18} />
        </button>
        <div className="absolute bottom-3 left-4 flex flex-wrap gap-1.5">
          {cat && <Tag tone="ink" icon={<CategoryIcon id={a.category} size={12} />}>{cat.label}</Tag>}
          {a.recurrence !== "none" && <Tag tone="dusk" icon={<Repeat size={11} />}>{a.recurrence}</Tag>}
          {a.womenOnly && <Tag tone="coral" icon={<Venus size={11} />}>women only</Tag>}
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="font-display text-2xl font-extrabold leading-tight text-ink">{a.title}</h1>

        {a.organizer && (
          <Link href={`/u/${a.organizer.username}`} className="mt-3 flex items-center gap-2.5">
            <Avatar name={a.organizer.name} seed={a.organizer.avatarSeed} size={40} verified={a.organizer.verification !== "none"} />
            <div className="flex-1">
              <p className="text-sm font-bold text-ink">Hosted by {a.organizer.name}</p>
              <p className="text-xs text-ink-soft"><Star size={11} className="mb-px inline text-amber" fill="currentColor" /> {a.organizer.hostRating || "new"} · {a.organizer.organized} hosted · {a.organizer.attended ? Math.round((a.organizer.attended / (a.organizer.attended + (a.organizer.noShows ?? 0))) * 100) : 100}% show-up</p>
            </div>
            <ChevronRight size={18} className="text-ink-faint" />
          </Link>
        )}

        {/* Countdown */}
        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-coral-soft px-4 py-2.5 text-sm font-bold text-coral-ink">
          <Hourglass size={16} /> Starts {relativeTime(a.startAt)}
        </div>

        <div className="mt-3 space-y-2.5 rounded-2xl border border-line bg-surface p-4">
          <Row icon={<CalendarDays size={17} className="text-coral" />}>{day.dow}, {day.day} {day.mon}</Row>
          <Row icon={<Clock size={17} className="text-coral" />}>{formatTimeRange(a.startAt, a.durationMins)} · {a.durationMins} min</Row>
          <Row icon={<MapPin size={17} className="text-coral" />}>{a.venueName ?? a.neighborhood}{a.distanceKm != null && a.distanceKm < 100 ? ` · ${a.distanceKm.toFixed(1)} km` : ""}</Row>
          {a.skillLevel && <Row icon={<Users size={17} className="text-coral" />}>{a.skillLevel} · {a.access}</Row>}
        </div>

        {/* Map + directions */}
        {hasGeo && (
          <div className="mt-3 overflow-hidden rounded-2xl border border-line">
            <div className="h-44 w-full">
              <MapView activities={[a]} center={[a.lng!, a.lat!]} />
            </div>
            <a href={mapsUrl!} target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 border-t border-line bg-surface py-3 text-sm font-bold text-coral">
              <Navigation size={16} /> Get directions in Google Maps
            </a>
          </div>
        )}

        {a.description && <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-soft">{a.description}</p>}

        {/* Who's in */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">Who&apos;s in</h2>
            <span className="text-sm font-semibold text-ink-soft">{a.going}/{a.capacity}</span>
          </div>
          <SpotsLeft capacity={a.capacity} going={a.going} className="mb-3" />
          {!!a.metCount && (
            <p className="mb-2.5 rounded-xl bg-green-soft px-3 py-2 text-sm font-bold text-green-ink">
              You&apos;ve played with {a.metNames?.join(" & ")}{a.metCount > (a.metNames?.length ?? 0) ? ` +${a.metCount - (a.metNames?.length ?? 0)} more` : ""} before
            </p>
          )}
          {a.attendees && a.attendees.length > 0 && (
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
              {a.attendees.map((u) => (
                <Link key={u.id} href={`/u/${u.username}`} className="flex w-14 shrink-0 flex-col items-center gap-1">
                  <Avatar name={u.name} seed={u.avatarSeed} size={46} verified={u.verification !== "none"} />
                  <span className="line-clamp-1 text-[11px] font-medium text-ink-soft">{u.name.split(" ")[0]}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-6 flex gap-2">
          {status === "in" ? (
            <Button variant="green" block size="lg" disabled={busy} onClick={() => rsvp("out")}>
              {busy ? <Loader2 className="animate-spin" size={20} /> : "You're in"}
            </Button>
          ) : status === "waitlist" ? (
            <Button variant="secondary" block size="lg" disabled={busy} onClick={() => rsvp("out")}>
              {busy ? <Loader2 className="animate-spin" size={20} /> : "On waitlist · leave"}
            </Button>
          ) : (
            <Button block size="lg" disabled={busy} onClick={() => rsvp("in")}>
              {busy ? <Loader2 className="animate-spin" size={20} /> : full ? "Join waitlist" : "I'm in"}
            </Button>
          )}
          {status === "in" && (
            <Link href={`/chats/activity_${a.id}`} className="grid size-14 shrink-0 place-items-center rounded-full bg-surface-2 text-ink">
              <MessageCircle size={22} />
            </Link>
          )}
        </div>

        {status === "in" && (
          <div className="mt-3 flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3">
            <span className="text-sm font-bold text-ink">Bringing friends? <span className="font-normal text-ink-soft">drag a mate in</span></span>
            <div className="flex items-center gap-3">
              <button onClick={() => rsvp("in", Math.max(0, (a.myPlusOnes ?? 0) - 1))} disabled={busy || (a.myPlusOnes ?? 0) === 0} className="grid size-9 place-items-center rounded-full border border-line-strong text-ink disabled:opacity-40"><Minus size={16} /></button>
              <span className="w-5 text-center font-display text-lg font-extrabold tabular-nums text-ink">{a.myPlusOnes ?? 0}</span>
              <button onClick={() => rsvp("in", (a.myPlusOnes ?? 0) + 1)} disabled={busy} className="grid size-9 place-items-center rounded-full border border-line-strong text-coral disabled:opacity-40"><Plus size={16} /></button>
            </div>
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2">
          <a href={`/api/activities/${a.id}/ics`} className="flex items-center justify-center gap-2 rounded-2xl border border-line-strong py-3 text-sm font-bold text-ink">
            <CalendarPlus size={16} className="text-coral" /> Add to calendar
          </a>
          <button onClick={() => setShareOpen(true)} className="flex items-center justify-center gap-2 rounded-2xl border border-line-strong py-3 text-sm font-bold text-ink">
            <Share2 size={16} className="text-coral" /> Invite a friend
          </button>
        </div>

        <ShareSheet
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          title={a.title}
          message={`${a.title} — ${day.dow} ${day.day} ${day.mon}, ${formatTimeRange(a.startAt, a.durationMins)} @ ${a.venueName ?? a.neighborhood}. ${a.spotsLeft > 0 ? `${a.spotsLeft} spots left` : "join the waitlist"}. Come with me on Spot`}
          url={typeof window !== "undefined" ? window.location.href : ""}
        />

        {a.groupId && (
          <Link href="/groups" className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-surface-2 px-4 py-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-ink"><Repeat size={16} className="text-dusk" /> Part of a recurring group — meet every week</span>
            <ChevronRight size={18} className="text-ink-faint" />
          </Link>
        )}

        {user?.id === a.organizerId && <HostTools activity={a} onChange={() => mutate()} />}

        {/* Similar nearby */}
        {others.length > 0 && (
          <div className="mt-7">
            <h2 className="mb-2 font-display text-base font-bold text-ink">More {cat?.label ?? "spots"} nearby</h2>
            <div className="space-y-3">
              {others.map((o) => <ActivityCard key={o.id} activity={o} category={catOf(o.category)} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 text-[15px] font-medium text-ink">
      {icon}<span>{children}</span>
    </div>
  );
}
