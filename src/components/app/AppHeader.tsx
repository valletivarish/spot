"use client";

import Link from "next/link";
import { Sparkles, Bell, MapPin, ChevronDown, Loader2, Search, MessageCircle } from "lucide-react";
import { useApp, useFlag } from "./AppContext";
import { useLocation } from "./LocationContext";
import { Avatar } from "@/components/ui/Avatar";

/** Zomato-style header: live location front and centre; page name is the eyebrow. */
export function AppHeader({ title, subtitle }: { title?: string; subtitle?: string }) {
  const { user } = useApp();
  const scout = useFlag("scout");
  const { loc, status, setOpen } = useLocation();
  const where = loc?.area || loc?.city || (status === "detecting" ? "Detecting…" : "Set location");

  return (
    <>
    <header className="sticky top-0 z-30 flex items-center gap-2.5 border-b border-line bg-paper px-4 py-2.5">
      <Link href="/profile" aria-label="Profile">
        <Avatar name={user?.name ?? "?"} seed={user?.avatarSeed} size={38} />
      </Link>
      <button onClick={() => setOpen(true)} className="press min-w-0 flex-1 text-left">
        <span className="flex items-center gap-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-faint">
          {title ?? "Location"} <ChevronDown size={11} />
        </span>
        <span className="flex items-center gap-1 font-display text-[17px] font-extrabold leading-tight text-ink">
          {status === "detecting" && !loc ? <Loader2 size={14} className="animate-spin text-coral" /> : <MapPin size={15} className="shrink-0 text-coral" />}
          <span className="line-clamp-1">{where}</span>
        </span>
      </button>
      <Link href="/people" className="press grid size-10 place-items-center rounded-full bg-surface-2 text-ink-soft transition-colors hover:text-ink" aria-label="Find people">
        <Search size={19} />
      </Link>
      {scout && (
        <Link href="/scout" className="press grid size-10 place-items-center rounded-full bg-surface-2 text-coral transition-colors hover:brightness-95" aria-label="Scout">
          <Sparkles size={19} />
        </Link>
      )}
      <Link href="/chats" className="press grid size-10 place-items-center rounded-full bg-surface-2 text-ink-soft transition-colors hover:text-ink" aria-label="Chats">
        <MessageCircle size={19} />
      </Link>
      <Link href="/notifications" className="press grid size-10 place-items-center rounded-full bg-surface-2 text-ink-soft transition-colors hover:text-ink" aria-label="Notifications">
        <Bell size={19} />
      </Link>
    </header>
    {subtitle && <p className="border-b border-line bg-paper px-4 py-1.5 text-xs text-ink-soft">{subtitle}</p>}
    </>
  );
}
