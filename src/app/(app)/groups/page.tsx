"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Plus } from "lucide-react";
import { fetcher } from "@/lib/client";
import { useApp } from "@/components/app/AppContext";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import type { GroupDTO } from "@/lib/dto";
import { AppHeader } from "@/components/app/AppHeader";
import { GroupCard } from "@/components/GroupCard";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);

export default function GroupsPage() {
  const { user } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Fetch user's groups
  const { data: myGroupsData } = useSWR<{ groups: GroupDTO[] }>(
    user ? "/api/groups?mine=true" : null,
    fetcher
  );

  // Fetch filtered groups
  const queryString = selectedCategory ? `?category=${selectedCategory}` : "";
  const { data: allGroupsData, isLoading: isLoadingAll } = useSWR<{
    groups: GroupDTO[];
  }>(`/api/groups${queryString}`, fetcher);

  const myGroups = myGroupsData?.groups ?? [];
  const allGroups = allGroupsData?.groups ?? [];

  return (
    <div>
      <AppHeader title="Groups" subtitle="Crews that meet every week — join one and become a regular." />

      {/* Create button */}
      <div className="sticky top-0 z-10 bg-paper px-4 py-3">
        <Link href="/create/group" className="block">
          <Button variant="primary" size="md" block>
            <Plus size={20} />
            Create a group
          </Button>
        </Link>
      </div>

      {/* Category filter chips */}
      <div className="border-b border-line px-4 py-3">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setSelectedCategory(null)}
            className={cn(
              "whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
              !selectedCategory
                ? "bg-coral text-white"
                : "bg-surface text-ink hover:bg-surface-2"
            )}
          >
            All
          </button>
          {DEFAULT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={cn(
                "whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
                selectedCategory === cat.id
                  ? "bg-coral text-white"
                  : "bg-surface text-ink hover:bg-surface-2"
              )}
            >
              <span className="inline-flex items-center gap-1.5"><CategoryIcon id={cat.id} size={14} /> {cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Your groups section */}
      {myGroups.length > 0 && (
        <section className="border-b border-line px-4 py-4">
          <h2 className="mb-3 font-display text-base font-bold text-ink">
            Your groups
          </h2>
          <div className="grid gap-3 grid-cols-2">
            {myGroups.map((g) => (
              <GroupCard key={g.id} group={g} category={catOf(g.category)} />
            ))}
          </div>
        </section>
      )}

      {/* All groups section */}
      <section className="px-4 py-4">
        {!isLoadingAll && allGroups.length === 0 ? (
          <EmptyState
            title="No groups yet"
            hint="Be the first to create a group in your area"
            action={
              <Link href="/create/group">
                <Button>Create a group</Button>
              </Link>
            }
          />
        ) : (
          <>
            <h2 className="mb-3 font-display text-base font-bold text-ink">
              Discover groups
            </h2>
            <div className="space-y-3">
              {isLoadingAll
                ? [0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-28 w-full" />
                  ))
                : allGroups.map((g) => (
                    <div key={g.id}>
                      <GroupCard group={g} category={catOf(g.category)} />
                    </div>
                  ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
