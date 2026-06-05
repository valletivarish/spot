"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import useSWR from "swr";
import { ArrowLeft, ChevronRight, Megaphone, Rocket, PartyPopper, Coffee, Trophy, UserMinus, Star, UtensilsCrossed, Clock, Dumbbell, BadgeCheck } from "lucide-react";
import { fetcher } from "@/lib/client";
import { templatesForBiz } from "@/lib/marketing";
import { Tag } from "@/components/ui/Tag";
import { Skeleton } from "@/components/ui/Skeleton";

const TPL_ICON: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  launch: Rocket, festival: PartyPopper, weekend_brunch: Coffee, ipl: Trophy, winback: UserMinus,
  review_drive: Star, menu_spotlight: UtensilsCrossed, off_peak: Clock, first_visit: Dumbbell, membership: BadgeCheck,
};
type Campaign = { id: string; type: string; title: string; status: string; channels: string[]; claimedCount: number; redeemedCount: number; perRedemption: number };

export default function Campaigns() {
  const { id } = useParams<{ id: string }>();
  const { data } = useSWR<{ bizType?: string; campaigns: Campaign[] }>(`/api/businesses/${id}/campaigns`, fetcher);
  const active = data?.campaigns ?? [];
  const templates = templatesForBiz(data?.bizType);

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <Link href={`/business/${id}/marketing`} className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></Link>
        <h1 className="font-display text-lg font-extrabold text-ink">Campaigns</h1>
      </header>

      <div className="space-y-5 px-4 pt-4">
        <section>
          <h2 className="mb-1 font-display text-base font-bold text-ink">Start a campaign</h2>
          <p className="mb-2 text-xs text-ink-soft">Pick a template, fill 3 fields, go live across channels in under 2 minutes.</p>
          <div className="space-y-2">
            {templates.map((t) => {
              const Icon = TPL_ICON[t.key] ?? Megaphone;
              return (
                <Link key={t.key} href={`/business/${id}/marketing/campaigns/new?template=${t.key}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 transition-shadow hover:shadow-[var(--shadow-sm)]">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coral-soft text-coral-ink"><Icon size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-ink">{t.label}</p>
                    <p className="line-clamp-1 text-xs text-ink-soft">{t.blurb}</p>
                  </div>
                  <ChevronRight size={18} className="shrink-0 text-ink-faint" />
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="mb-2 font-display text-base font-bold text-ink">Live &amp; recent</h2>
          {!data ? (
            <div className="space-y-2">{[0, 1].map((i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
          ) : active.length ? (
            <div className="space-y-2">
              {active.map((c) => (
                <div key={c.id} className="rounded-2xl border border-line bg-surface p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-display font-bold text-ink">{c.title}</p>
                    <Tag tone={c.status === "live" ? "green" : "default"}>{c.status}</Tag>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                    <span><b className="text-ink">{c.claimedCount}</b> claimed</span>
                    <span><b className="text-ink">{c.redeemedCount}</b> walk-ins</span>
                    <span>{`₹${c.perRedemption}`}/walk-in</span>
                    <span>{c.channels.join(", ")}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line-strong p-5 text-center">
              <p className="text-sm font-semibold text-ink">No campaigns yet</p>
              <p className="mt-0.5 text-xs text-ink-soft">Pick a template above to launch your first one.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
