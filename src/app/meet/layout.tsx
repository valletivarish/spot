"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Home, CalendarDays, Radio, UsersRound, MessageCircle, Users, ArrowLeftRight, Plus, Sparkles } from "lucide-react";
import { AdStrip } from "@/components/AdStrip";

const TABS = [
  { href: "/meet", label: "Home", Icon: Home },
  { href: "/meet/plans", label: "Plans", Icon: CalendarDays },
  { href: "/meet/vibes", label: "Vibes", Icon: Radio },
  { href: "/meet/groups", label: "Groups", Icon: UsersRound },
  { href: "/meet/chats", label: "Chats", Icon: MessageCircle },
];

export default function MeetLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [photo, setPhoto] = useState("");

  useEffect(() => {
    fetch("/api/me/profile").then((r) => r.json()).then((d) => d?.photo && setPhoto(d.photo)).catch(() => {});
  }, []);

  async function toDating() {
    try {
      await fetch("/api/me/mode", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "dating" }),
      });
    } catch {}
    router.push("/dating");
  }

  const showStrip = TABS.some((t) => t.href === path);

  return (
    <div className="theme-day relative z-10 flex min-h-dvh flex-col bg-bg text-ink">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/85 px-4 py-2.5 backdrop-blur-xl pt-[max(0.625rem,env(safe-area-inset-top))]">
        <Link href="/meet/you" className="press flex items-center gap-2">
          {photo ? (
            <img src={photo} alt="You" className="size-7 rounded-full object-cover" />
          ) : (
            <span className="grid size-7 place-items-center rounded-full bg-mint text-white">
              <Users size={14} strokeWidth={2.5} />
            </span>
          )}
          <span className="font-display text-lg font-semibold tracking-tight text-ink">Friends</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/meet/scout" aria-label="Scout" className="press grid size-9 place-items-center rounded-full border border-line bg-surface text-mint-deep">
            <Sparkles size={17} />
          </Link>
          <button
            onClick={toDating}
            className="press flex items-center gap-1.5 rounded-full border border-rose/40 bg-rose-soft px-3 py-1.5 text-xs font-semibold text-rose"
          >
            <ArrowLeftRight size={13} /> Dating
          </button>
        </div>
      </header>

      <main className={`flex-1 ${showStrip ? "pb-52" : "pb-24"}`}>{children}</main>

      {showStrip && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[9rem] z-40 mx-auto max-w-[440px] px-4">
          <div className="flex justify-end">
            <Link
              href="/meet/create"
              aria-label="Start a plan"
              className="press pop-in pointer-events-auto grid size-14 place-items-center rounded-full bg-mint text-white"
              style={{ boxShadow: "var(--shadow-mint)" }}
            >
              <Plus size={26} />
            </Link>
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        {showStrip && <div className="mb-2">{<AdStrip />}</div>}
        <div className="isolate flex items-center justify-between rounded-full border border-line bg-bg-2/90 px-2 py-2 backdrop-blur-xl" style={{ boxShadow: "var(--shadow-pop)" }}>
          {TABS.map(({ href, label, Icon }) => {
            const active = path === href;
            return (
              <Link
                key={href}
                href={href}
                className={`press relative flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold tracking-wide transition-colors ${
                  active ? "text-mint" : "text-ink-faint"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="meet-tab"
                    className="absolute inset-0 -z-10 rounded-full bg-mint-soft"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <Icon size={20} strokeWidth={active ? 2.5 : 2} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
