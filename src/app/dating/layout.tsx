"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Flame, Heart, User, ArrowLeftRight } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { switchWorld } from "@/lib/worldSwitch";
import { TabIcon } from "@/components/TabIcon";
import { RouteSkeleton, PendingFlag } from "@/components/RouteSkeleton";

const TABS = [
  { href: "/dating", label: "Discover", Icon: Flame, play: "flicker" as const },
  { href: "/dating/matches", label: "Matches", Icon: Heart, play: "beat" as const },
  { href: "/dating/profile", label: "You", Icon: User, play: "nod" as const },
];

export default function DatingLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [pending, setPending] = useState(false); // a tab was tapped and its screen is still on the way
  const router = useRouter();
  // a chat opened from here loads in the night theme (read by the chat skeleton)
  useEffect(() => {
    try {
      sessionStorage.setItem("spot:chat-world", "dating");
    } catch {}
  }, []);

  return (
    <div className="relative z-10 flex min-h-dvh flex-col">
      <div className="flex-1 pb-24">{pending ? <RouteSkeleton /> : children}</div>

      <nav data-tabbar className="[view-transition-name:tabbar] fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        <div
          className="isolate flex items-center justify-between rounded-[28px] border border-white/10 bg-white/[0.07] px-2 py-2 backdrop-blur-2xl"
          style={{ boxShadow: "0 18px 40px -12px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.06)" }}
        >
          {TABS.map(({ href, label, Icon, play }) => {
            const active = path === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={() => !active && haptic("tick", "tab")}
                className={`press relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition-colors ${
                  active ? "text-white" : "text-white/50"
                }`}
              >
                <PendingFlag onPending={setPending} />
                {active && (
                  <motion.span
                    layoutId="dating-tab"
                    className="absolute inset-0 -z-10 rounded-2xl bg-gradient-to-b from-rose to-rose-deep"
                    style={{ boxShadow: "var(--shadow-rose)" }}
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <TabIcon Icon={Icon} active={active} play={play} strokeWidth={active ? 2.3 : 1.8} fill={active && href !== "/dating" ? "currentColor" : "none"} />
                {label}
              </Link>
            );
          })}
          <button
            onClick={(e) => switchWorld("meet", e.currentTarget, router)}
            className="press flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold text-mint"
          >
            <ArrowLeftRight size={20} strokeWidth={1.8} />
            Friends
          </button>
        </div>
      </nav>
    </div>
  );
}
