"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { MapPin, Clock, Repeat, Venus, Star, Users } from "lucide-react";
import type { ActivityDTO } from "@/lib/dto";
import type { Category } from "@/lib/config";
import { formatDay, formatTimeRange, formatKm } from "@/lib/utils";
import { SpotsLeft } from "./ui/SpotsLeft";
import { AvatarStack } from "./ui/Avatar";
import { Tag } from "./ui/Tag";
import { CategoryIcon } from "./ui/CategoryIcon";

/** Ticket-stub activity card — the signature surface of the app. */
export function ActivityCard({
  activity,
  category,
  index = 0,
}: {
  activity: ActivityDTO;
  category?: Category;
  index?: number;
}) {
  const color = category?.color ?? "#FF5A3C";
  const day = formatDay(activity.startAt);
  const attendees = activity.attendees ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, delay: Math.min(index, 8) * 0.045, ease: [0.22, 1, 0.36, 1] }}
      whileTap={{ scale: 0.985 }}
    >
      <Link
        href={`/spots/${activity.id}`}
        className="group block overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow-md)]"
      >
        <div className="flex">
          {/* Left rail — solid category colour + date block */}
          <div className="flex w-[84px] shrink-0 flex-col items-center justify-center gap-0.5 text-white" style={{ background: color }}>
            <CategoryIcon id={activity.category} size={24} className="drop-shadow" />
            <span className="mt-1 text-[10px] font-bold uppercase tracking-wide opacity-90">{day.dow}</span>
            <span className="font-display text-2xl font-extrabold leading-none">{day.day}</span>
            <span className="text-[10px] font-bold uppercase tracking-wide opacity-90">{day.mon}</span>
          </div>

          {/* Perforation */}
          <div className="perforation w-3.5 shrink-0" aria-hidden />

          {/* Content */}
          <div className="min-w-0 flex-1 px-3.5 py-3">
            <div className="flex items-start gap-2">
              <h3 className="line-clamp-1 flex-1 break-words font-display text-[16px] font-bold text-ink">{activity.title}</h3>
              {activity.sponsoredBy && <Tag tone="amber">Promoted</Tag>}
            </div>

            <div className="mt-1 flex items-center gap-1 text-[13px] text-ink-soft">
              <MapPin size={13} className="shrink-0 text-coral" />
              <span className="line-clamp-1">{activity.venueName ?? activity.neighborhood}</span>
              {typeof activity.distanceKm === "number" && (
                <span className="shrink-0 text-ink-faint">· {formatKm(activity.distanceKm)}</span>
              )}
            </div>

            <div className="mt-0.5 flex items-center gap-1 text-[13px] text-ink-soft">
              <Clock size={13} className="shrink-0 text-ink-faint" />
              <span>{formatTimeRange(activity.startAt, activity.durationMins)}</span>
            </div>

            {activity.organizer && (
              <div className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-faint">
                <Star size={12} className="shrink-0 text-amber" fill="currentColor" />
                <span className="line-clamp-1">{activity.organizer.name} · {activity.organizer.hostRating || "new host"}</span>
              </div>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {activity.skillLevel && <Tag tone="green">{activity.skillLevel}</Tag>}
              {activity.recurrence !== "none" && <Tag tone="dusk" icon={<Repeat size={11} />}>{activity.recurrence}</Tag>}
              {activity.womenOnly && <Tag tone="coral" icon={<Venus size={11} />}>women only</Tag>}
            </div>

            <div className="mt-2.5 flex items-center justify-between">
              <div className="flex min-w-0 items-center gap-2">
                {attendees.length > 0 && (
                  <AvatarStack people={attendees.map((a) => ({ name: a.name, seed: a.avatarSeed }))} size={24} />
                )}
                {activity.metCount ? (
                  <span className="inline-flex items-center gap-1 line-clamp-1 text-xs font-bold text-green-ink"><Users size={12} className="shrink-0" />{activity.metNames?.[0]}{activity.metCount > 1 ? ` +${activity.metCount - 1}` : ""} you&apos;ve met</span>
                ) : (
                  <span className="text-xs font-semibold text-ink-soft">{activity.going} going</span>
                )}
              </div>
              <SpotsLeft capacity={activity.capacity} going={activity.going} />
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
