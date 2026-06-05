"use client";

import Link from "next/link";
import useSWR from "swr";
import { Users } from "lucide-react";
import { fetcher } from "@/lib/client";
import { Avatar } from "@/components/ui/Avatar";
import type { UserDTO } from "@/lib/dto";

// "People you've met" - the co-attendance graph made visible and re-connectable.
export function MetRail() {
  const { data } = useSWR<{ people: UserDTO[] }>("/api/me/met", fetcher);
  const people = data?.people;
  if (!data || !people || people.length === 0) return null;

  return (
    <section className="mt-4 px-4">
      <h2 className="mb-2.5 flex items-center gap-1.5 font-display text-base font-bold text-ink">
        <Users size={16} className="text-coral" /> People you&apos;ve met
      </h2>
      <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-1">
        {people.map((u) => (
          <Link key={u.id} href={`/u/${u.username}`} className="press flex w-16 shrink-0 flex-col items-center gap-1.5 text-center">
            <Avatar name={u.name} seed={u.avatarSeed} size={54} verified={u.verification !== "none"} />
            <span className="line-clamp-1 w-full text-[11px] font-semibold text-ink-soft">{u.name.split(" ")[0]}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
