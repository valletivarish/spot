"use client";

import Link from "next/link";
import { Sparkles, Bell } from "lucide-react";
import { useApp, useFlag } from "./AppContext";
import { Avatar } from "@/components/ui/Avatar";
import { SpotPin } from "@/components/ui/SpotPin";

export function AppHeader({ title, subtitle }: { title?: string; subtitle?: string }) {
  const { user } = useApp();
  const scout = useFlag("scout");

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/85 px-4 py-3 backdrop-blur-xl">
      <Link href="/profile" aria-label="Profile">
        <Avatar name={user?.name ?? "?"} seed={user?.avatarSeed} size={38} />
      </Link>
      <div className="min-w-0 flex-1">
        {title ? (
          <>
            <h1 className="font-display text-xl font-extrabold leading-tight text-ink">{title}</h1>
            {subtitle && <p className="text-xs text-ink-soft">{subtitle}</p>}
          </>
        ) : (
          <span className="flex items-center gap-1.5">
            <SpotPin size={20} />
            <span className="font-display text-lg font-extrabold text-ink">Spot</span>
          </span>
        )}
      </div>
      {scout && (
        <Link href="/scout" className="grid size-10 place-items-center rounded-full bg-surface-2 text-coral" aria-label="Scout">
          <Sparkles size={19} />
        </Link>
      )}
      <Link href="/notifications" className="grid size-10 place-items-center rounded-full bg-surface-2 text-ink-soft" aria-label="Notifications">
        <Bell size={19} />
      </Link>
    </header>
  );
}
