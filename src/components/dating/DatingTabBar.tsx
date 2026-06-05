"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Flame, Sparkles, User, ArrowLeftRight } from "lucide-react";
import { apiPost } from "@/lib/client";
import { cn } from "@/lib/utils";

// The dating shell nav. Uses the rose accent (not coral) so the mode reads as a
// distinct interface while staying on the global design system.
export function DatingTabBar() {
  const path = usePathname();
  const router = useRouter();

  async function toFriends() {
    try { await apiPost("/api/me/mode", { mode: "meet" }); } catch { /* ignore */ }
    router.push("/");
  }

  const items = [
    { label: "Discover", icon: Flame, href: "/dating", active: path === "/dating" },
    { label: "Matches", icon: Sparkles, href: "/dating/matches", active: path.startsWith("/dating/matches") },
    { label: "You", icon: User, href: "/dating/profile", active: path.startsWith("/dating/profile") },
  ];

  return (
    <nav className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[480px] px-3 pb-3">
      <div className="pointer-events-auto flex items-stretch rounded-[26px] border border-line bg-surface py-1.5 shadow-[0_8px_30px_rgba(26,23,20,0.12)]">
        {items.map((it) => {
          const Icon = it.icon;
          return (
            <Link key={it.label} href={it.href}
              className={cn("relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition-colors", it.active ? "text-rose" : "text-ink-faint")}>
              {it.active && <span className="absolute inset-x-1 inset-y-0.5 rounded-2xl bg-rose/15" />}
              <Icon size={21} strokeWidth={it.active ? 2.5 : 2} className="relative z-10" />
              <span className="relative z-10">{it.label}</span>
            </Link>
          );
        })}
        <button onClick={toFriends}
          className="press relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold text-ink-faint">
          <ArrowLeftRight size={21} strokeWidth={2} />
          <span>Friends</span>
        </button>
      </div>
    </nav>
  );
}
