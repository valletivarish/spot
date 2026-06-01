import Link from "next/link";
import { Users, CalendarDays } from "lucide-react";
import type { GroupDTO } from "@/lib/dto";
import type { Category } from "@/lib/config";
import { CategoryCover } from "./ui/CategoryCover";
import { Tag } from "./ui/Tag";

export function GroupCard({
  group,
  category,
}: {
  group: GroupDTO;
  category?: Category;
}) {
  const color = category?.color ?? "#0E9E6E";
  const emoji = category?.emoji ?? "👥";
  const days = group.recurringDays?.length
    ? group.recurringDays.map((d) => d[0].toUpperCase() + d.slice(1)).join(" · ")
    : null;

  return (
    <Link
      href={`/groups/${group.slug}`}
      className="block overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow-md)]"
    >
      <CategoryCover color={color} emoji={emoji} id={group.category} className="h-20 w-full" rounded="rounded-none" />
      <div className="px-3.5 py-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-display text-[16px] font-bold text-ink">{group.name}</h3>
          {group.womenOnly && <Tag tone="coral">women</Tag>}
        </div>
        <p className="mt-0.5 text-[13px] text-ink-soft">{group.neighborhood}</p>
        <div className="mt-2 flex items-center gap-3 text-xs font-semibold text-ink-soft">
          <span className="flex items-center gap-1">
            <Users size={13} className="text-green" /> {group.memberCount} members
          </span>
          {days && (
            <span className="flex items-center gap-1">
              <CalendarDays size={13} className="text-dusk" /> {days}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
