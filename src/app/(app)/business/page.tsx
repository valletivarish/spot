"use client";

import Link from "next/link";
import useSWR from "swr";
import { BadgeCheck, Store, ChevronRight, Lock } from "lucide-react";
import { fetcher } from "@/lib/client";
import { useFlag } from "@/components/app/AppContext";
import { bizCategory } from "@/lib/marketing";
import { AppHeader } from "@/components/app/AppHeader";
import { CategoryCover } from "@/components/ui/CategoryCover";
import { Tag } from "@/components/ui/Tag";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";

type Biz = { id: string; name: string; category: string; bizType?: string; neighborhood: string; verified: boolean; photoSeed: string; subscriptionTier?: string; promoted: boolean };

export default function BusinessDirectory() {
  const enabled = useFlag("biz.profiles");
  const { data } = useSWR<{ businesses: Biz[]; enabled: boolean }>(enabled ? "/api/businesses" : null, fetcher);

  if (!enabled) {
    return (
      <div>
        <AppHeader title="Local" subtitle="Places & offers near you, always free for you." />
        <EmptyState
          icon={<Lock size={30} className="text-ink-faint" />}
          title="Not live yet"
          hint="The hyperlocal business layer ships with the app but stays off until communities are dense. A founder can flip it on in the console, no deploy."
          action={<Link href="/founder"><Button variant="secondary">Open Founder Console</Button></Link>}
        />
      </div>
    );
  }

  return (
    <div className="pb-28">
      <AppHeader title="Local" subtitle="Places & offers near you, always free for you." />
      <div className="space-y-3 px-4 pt-3">
        {!data ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)
          : data.businesses.length === 0 ? (
            <EmptyState
              icon={<Store size={28} className="text-ink-faint" />}
              title="No local spots yet"
              hint="Approved restaurants and cafés near you will show up here with offers you can claim."
            />
          ) : data.businesses.map((b) => {
            const cat = bizCategory(b.bizType ?? b.category);
            return (
              <Link key={b.id} href={`/business/${b.id}`} className="flex overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-sm)]">
                <CategoryCover color="#FF5A3C" id={b.bizType ?? b.category} className="h-auto w-24 shrink-0" rounded="rounded-none" />
                <div className="flex-1 px-3.5 py-3">
                  <div className="flex items-center gap-1.5">
                    <Store size={14} className="text-ink-faint" />
                    <span className="font-display font-bold text-ink">{b.name}</span>
                    {b.verified && <BadgeCheck size={15} className="text-coral" />}
                  </div>
                  <p className="mt-0.5 text-sm text-ink-soft">{b.neighborhood}</p>
                  <div className="mt-2 flex gap-1.5">
                    {b.promoted && <Tag tone="amber">Promoted</Tag>}
                    {cat && <Tag tone="green">{cat.label}</Tag>}
                  </div>
                </div>
              </Link>
            );
          })}

        {/* Quiet owner entry — not a primary tab, owners are usually diners too. */}
        <Link href="/for-business" className="mt-1 flex items-center gap-3 rounded-2xl border border-line bg-surface-2 px-4 py-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-coral-soft text-coral-ink"><Store size={16} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-ink">Own a restaurant or café?</p>
            <p className="text-xs text-ink-soft">Get started on Spot for Business.</p>
          </div>
          <ChevronRight size={18} className="shrink-0 text-ink-faint" />
        </Link>
      </div>
    </div>
  );
}
