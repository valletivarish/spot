"use client";

import Link from "next/link";
import useSWR from "swr";
import { BadgeCheck, Store, Megaphone, Lock } from "lucide-react";
import { fetcher } from "@/lib/client";
import { useFlag } from "@/components/app/AppContext";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { AppHeader } from "@/components/app/AppHeader";
import { CategoryCover } from "@/components/ui/CategoryCover";
import { Tag } from "@/components/ui/Tag";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);
type Biz = { id: string; name: string; category: string; neighborhood: string; verified: boolean; photoSeed: string; subscriptionTier?: string; promoted: boolean };

export default function BusinessDirectory() {
  const enabled = useFlag("biz.profiles");
  const { data } = useSWR<{ businesses: Biz[]; enabled: boolean }>(enabled ? "/api/businesses" : null, fetcher);

  if (!enabled) {
    return (
      <div>
        <AppHeader title="Local" subtitle="Places & offers near you — always free for you." />
        <EmptyState
          icon={<Lock size={30} className="text-ink-faint" />}
          title="Not live yet"
          hint="The hyperlocal business layer ships with the app but stays off until communities are dense. A founder can flip it on in the console — no deploy."
          action={<Link href="/founder"><Button variant="secondary">Open Founder Console</Button></Link>}
        />
      </div>
    );
  }

  return (
    <div className="pb-28">
      <AppHeader title="Local" subtitle="Places & offers near you — always free for you." />
      <div className="space-y-3 px-4 pt-3">
        <Link href="/business/new" className="flex items-center gap-3 rounded-2xl border border-dashed border-coral/40 bg-coral-soft/50 p-4 transition-colors hover:bg-coral-soft">
          <Megaphone className="text-coral" />
          <div className="flex-1">
            <p className="font-bold text-ink">List your business</p>
            <p className="text-xs text-ink-soft">Get discovered by nearby communities — claim or add your spot, then pick a plan.</p>
          </div>
          <span className="rounded-full bg-coral px-3 py-1.5 text-xs font-bold text-white">List</span>
        </Link>

        {!data ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)
          : data.businesses.map((b) => {
            const c = catOf(b.category);
            return (
              <Link key={b.id} href={`/business/${b.id}`} className="flex overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-sm)]">
                <CategoryCover color={c?.color ?? "#FF5A3C"} emoji={c?.emoji ?? ""} id={b.category} className="h-auto w-24 shrink-0" rounded="rounded-none" />
                <div className="flex-1 px-3.5 py-3">
                  <div className="flex items-center gap-1.5">
                    <Store size={14} className="text-ink-faint" />
                    <span className="font-display font-bold text-ink">{b.name}</span>
                    {b.verified && <BadgeCheck size={15} className="text-coral" />}
                  </div>
                  <p className="mt-0.5 text-sm text-ink-soft">{b.neighborhood}</p>
                  <div className="mt-2 flex gap-1.5">
                    {b.promoted && <Tag tone="amber">Promoted</Tag>}
                    {c && <Tag tone="green">{c.label}</Tag>}
                  </div>
                </div>
              </Link>
            );
          })}
      </div>
    </div>
  );
}
