"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import useSWR from "swr";
import { useState } from "react";
import { ArrowLeft, MapPin, Clock, CalendarDays, Repeat, Venus, Users, Loader2, ChevronRight } from "lucide-react";
import { fetcher, apiPost } from "@/lib/client";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import type { ActivityDTO } from "@/lib/dto";
import { CategoryCover } from "@/components/ui/CategoryCover";
import { SpotsLeft } from "@/components/ui/SpotsLeft";
import { Avatar, AvatarStack } from "@/components/ui/Avatar";
import { Tag } from "@/components/ui/Tag";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatDay, formatTimeRange } from "@/lib/utils";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);

export default function SpotDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, mutate, isLoading } = useSWR<{ activity: ActivityDTO }>(`/api/activities/${id}`, fetcher);
  const [busy, setBusy] = useState(false);
  const a = data?.activity;

  async function rsvp(next: "in" | "out") {
    setBusy(true);
    try {
      const r = await apiPost<{ activity: ActivityDTO }>(`/api/activities/${id}/rsvp`, { status: next });
      mutate(r, false);
    } catch { /* ignore */ } finally { setBusy(false); }
  }

  if (isLoading || !a) {
    return (
      <div className="p-4">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="mt-4 h-6 w-2/3" />
        <Skeleton className="mt-2 h-4 w-1/2" />
      </div>
    );
  }

  const cat = catOf(a.category);
  const day = formatDay(a.startAt);
  const status = a.myStatus;
  const full = a.spotsLeft === 0 && status !== "in";

  return (
    <div className="pb-8">
      <div className="relative">
        <CategoryCover color={cat?.color ?? "#FF5A3C"} emoji={cat?.emoji ?? "📍"} className="h-44 w-full" rounded="rounded-none" />
        <button onClick={() => router.back()} className="absolute left-3 top-3 grid size-10 place-items-center rounded-full bg-paper/80 text-ink backdrop-blur">
          <ArrowLeft size={20} />
        </button>
        <div className="absolute bottom-3 left-4 flex gap-1.5">
          {cat && <Tag tone="ink">{cat.emoji} {cat.label}</Tag>}
          {a.recurrence !== "none" && <Tag tone="dusk" icon={<Repeat size={11} />}>{a.recurrence}</Tag>}
          {a.womenOnly && <Tag tone="coral" icon={<Venus size={11} />}>women only</Tag>}
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="font-display text-2xl font-extrabold leading-tight text-ink">{a.title}</h1>

        {a.organizer && (
          <Link href={`/u/${a.organizer.username}`} className="mt-3 flex items-center gap-2.5">
            <Avatar name={a.organizer.name} seed={a.organizer.avatarSeed} size={40} verified={a.organizer.verification !== "none"} />
            <div>
              <p className="text-sm font-bold text-ink">Hosted by {a.organizer.name}</p>
              <p className="text-xs text-ink-soft">★ {a.organizer.hostRating || "new"} · {a.organizer.organized} hosted</p>
            </div>
          </Link>
        )}

        <div className="mt-4 space-y-2.5 rounded-2xl border border-line bg-surface p-4">
          <Row icon={<CalendarDays size={17} className="text-coral" />}>{day.dow}, {day.day} {day.mon}</Row>
          <Row icon={<Clock size={17} className="text-coral" />}>{formatTimeRange(a.startAt, a.durationMins)} · {a.durationMins} min</Row>
          <Row icon={<MapPin size={17} className="text-coral" />}>{a.venueName ?? a.neighborhood}{a.distanceKm != null ? ` · ${a.distanceKm.toFixed(1)} km` : ""}</Row>
          {a.skillLevel && <Row icon={<Users size={17} className="text-coral" />}>{a.skillLevel} · {a.access}</Row>}
        </div>

        {a.description && <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-soft">{a.description}</p>}

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-ink">Who&apos;s in</h2>
            <span className="text-sm font-semibold text-ink-soft">{a.going}/{a.capacity}</span>
          </div>
          <div className="flex items-center gap-3">
            {a.attendees && a.attendees.length > 0 && (
              <AvatarStack people={a.attendees.map((u) => ({ name: u.name, seed: u.avatarSeed }))} max={6} size={36} />
            )}
            <SpotsLeft capacity={a.capacity} going={a.going} />
          </div>
        </div>

        {a.groupId && (
          <Link href={`/groups`} className="mt-4 flex items-center justify-between rounded-2xl border border-line bg-surface-2 px-4 py-3">
            <span className="flex items-center gap-2 text-sm font-semibold text-ink"><Repeat size={16} className="text-dusk" /> Part of a recurring group</span>
            <ChevronRight size={18} className="text-ink-faint" />
          </Link>
        )}

        <div className="mt-6">
          {status === "in" ? (
            <Button variant="green" block size="lg" disabled={busy} onClick={() => rsvp("out")}>
              {busy ? <Loader2 className="animate-spin" size={20} /> : "You're in ✓  ·  tap to leave"}
            </Button>
          ) : status === "waitlist" ? (
            <Button variant="secondary" block size="lg" disabled={busy} onClick={() => rsvp("out")}>
              {busy ? <Loader2 className="animate-spin" size={20} /> : "On the waitlist · leave"}
            </Button>
          ) : (
            <Button block size="lg" disabled={busy} onClick={() => rsvp("in")}>
              {busy ? <Loader2 className="animate-spin" size={20} /> : full ? "Join waitlist" : "I'm in"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 text-[15px] font-medium text-ink">
      {icon}
      <span>{children}</span>
    </div>
  );
}
