"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Users, CalendarDays } from "lucide-react";
import type { GroupDTO } from "@/lib/dto";
import type { Category } from "@/lib/config";
import { CategoryCover } from "./ui/CategoryCover";
import { Tag } from "./ui/Tag";

export function GroupCard({
  group,
  category,
  index = 0,
}: {
  group: GroupDTO;
  category?: Category;
  index?: number;
}) {
  const color = category?.color ?? "#0E9E6E";
  const days = group.recurringDays?.length
    ? group.recurringDays.map((d) => d[0].toUpperCase() + d.slice(1)).join(" · ")
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, delay: Math.min(index, 8) * 0.045, ease: [0.22, 1, 0.36, 1] }}
      whileTap={{ scale: 0.985 }}
    >
      <Link
        href={`/groups/${group.slug}`}
        className="block overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow-md)]"
      >
        <CategoryCover color={color} id={group.category} className="h-20 w-full" rounded="rounded-none" />
        <div className="px-3.5 py-3">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 break-words font-display text-[16px] font-bold text-ink">{group.name}</h3>
            {group.womenOnly && <Tag tone="coral">women</Tag>}
          </div>
          <p className="mt-0.5 text-[13px] text-ink-soft">{group.neighborhood}</p>
          <div className="mt-2 flex items-center gap-3 text-xs font-semibold text-ink-soft">
            <span className="flex items-center gap-1"><Users size={13} className="text-green" /> {group.memberCount} members</span>
            {days && <span className="flex items-center gap-1"><CalendarDays size={13} className="text-dusk" /> {days}</span>}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
