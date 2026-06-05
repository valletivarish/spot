"use client";

import Link from "next/link";
import useSWR from "swr";
import { ChevronRight, UserPlus } from "lucide-react";
import { fetcher } from "@/lib/client";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import type { UserDTO } from "@/lib/dto";

type Person = UserDTO & { sharedInterests?: string[]; distanceKm?: number };
const catLabel = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id)?.label ?? id;

// A compact, uncluttered "people near you" strip on Home. One reason per person
// (shared interest, else distance) so it nudges meeting without feeling like a list.
export function PeopleRail() {
  const { data } = useSWR<{ users: Person[] }>("/api/users", fetcher);
  const people = data?.users?.slice(0, 12);
  if (data && (!people || people.length === 0)) return null;

  return (
    <section className="pt-4">
      <div className="mb-2 flex items-center justify-between px-4">
        <h2 className="font-display text-base font-bold text-ink">People near you</h2>
        <Link href="/people" className="flex items-center text-sm font-semibold text-coral">See all <ChevronRight size={16} /></Link>
      </div>
      {!data ? (
        <div className="flex gap-3 px-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="size-[104px] shrink-0 rounded-2xl" />)}</div>
      ) : (
        <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-1">
          {people!.map((u) => {
            const reason = u.sharedInterests?.length
              ? `Also into ${catLabel(u.sharedInterests[0])}`
              : u.distanceKm != null ? `${u.distanceKm.toFixed(1)} km away`
              : u.neighborhood ?? "Nearby";
            return (
              <Link key={u.id} href={`/u/${u.username}`}
                className="flex w-28 shrink-0 flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface p-3 text-center shadow-[var(--shadow-sm)]">
                <Avatar name={u.name} seed={u.avatarSeed} size={48} verified={u.verification !== "none"} />
                <span className="line-clamp-1 w-full text-xs font-bold text-ink">{u.name.split(" ")[0]}</span>
                <span className="line-clamp-1 w-full text-[10px] font-semibold text-coral-ink">{reason}</span>
              </Link>
            );
          })}
          <Link href="/people" className="flex w-28 shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line-strong p-3 text-center text-ink-soft">
            <span className="grid size-12 place-items-center rounded-full bg-surface-2"><UserPlus size={20} /></span>
            <span className="text-xs font-bold">Find more</span>
          </Link>
        </div>
      )}
    </section>
  );
}
