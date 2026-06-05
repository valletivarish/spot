"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Megaphone, Store, ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";

// The owner's portal nav, shown on the marketing cockpit so the business space feels
// distinct from the diner app. "Spot" switches back to the diner experience.
export function BusinessTabBar({ id }: { id: string }) {
  const path = usePathname();
  const base = `/business/${id}/marketing`;
  const items = [
    { label: "Cockpit", icon: LayoutGrid, href: base, active: path === base },
    { label: "Campaigns", icon: Megaphone, href: `${base}/campaigns`, active: path.startsWith(`${base}/campaigns`) },
    { label: "Listing", icon: Store, href: `/business/${id}`, active: path === `/business/${id}` },
    { label: "Spot", icon: ArrowLeftRight, href: "/", active: false },
  ];

  return (
    <nav className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[480px] px-3 pb-3">
      <div className="pointer-events-auto flex items-stretch rounded-[26px] border border-line bg-surface py-1.5 shadow-[0_8px_30px_rgba(26,23,20,0.12)]">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <Link key={it.label} href={it.href}
              className={cn("relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition-colors", it.active ? "text-coral" : "text-ink-faint")}>
              {it.active && <span className="absolute inset-x-1 inset-y-0.5 rounded-2xl bg-coral-soft" />}
              <Icon size={21} strokeWidth={it.active ? 2.5 : 2} className="relative z-10" />
              <span className="relative z-10">{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
