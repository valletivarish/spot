"use client";

import Link from "next/link";
import { Radio } from "lucide-react";
import type { VibeDTO } from "@/lib/dto";

export function VibeRail({ vibes }: { vibes: VibeDTO[] }) {
  if (!vibes.length) return null;
  return (
    <section className="py-2">
      <div className="flex items-center justify-between px-4">
        <h2 className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
          <Radio size={15} className="text-coral" /> Live vibes
        </h2>
        <Link href="/vibes" className="text-xs font-semibold text-coral">See all</Link>
      </div>
      <div className="no-scrollbar mt-2 flex gap-2.5 overflow-x-auto px-4 pb-1">
        {vibes.map((v) => (
          <Link
            key={v.id}
            href={`/vibes/${v.id}`}
            className="flex w-40 shrink-0 flex-col gap-2 rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow-sm)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-2xl">{v.emoji}</span>
              <span className="flex items-center gap-1 text-[11px] font-bold text-coral">
                <span className="size-1.5 animate-pulse rounded-full bg-coral" /> live
              </span>
            </div>
            <p className="line-clamp-2 text-sm font-semibold leading-tight text-ink">{v.title}</p>
            <p className="text-xs text-ink-faint">{v.participantCount} vibing</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
