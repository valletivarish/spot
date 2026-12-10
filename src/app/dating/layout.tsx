"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Flame, Heart, User, ArrowLeftRight } from "lucide-react";
import { haptic } from "@/lib/haptics";

const TABS = [
  { href: "/dating", label: "Discover", Icon: Flame },
  { href: "/dating/matches", label: "Matches", Icon: Heart },
  { href: "/dating/profile", label: "You", Icon: User },
];

export default function DatingLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();

  async function toFriends() {
    haptic("heavy");
    try {
      await fetch("/api/me/mode", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "meet" }),
      });
    } catch {}
    router.push("/meet");
  }

  return (
    <div className="relative z-10 flex min-h-dvh flex-col">
      <div className="flex-1 pb-24">{children}</div>

      <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        <div
          className="isolate flex items-center justify-between rounded-[28px] border border-white/10 bg-white/[0.07] px-2 py-2 backdrop-blur-2xl"
          style={{ boxShadow: "0 18px 40px -12px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.06)" }}
        >
          {TABS.map(({ href, label, Icon }) => {
            const active = path === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={() => !active && haptic("tick")}
                className={`press relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition-colors ${
                  active ? "text-white" : "text-white/50"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dating-tab"
                    className="absolute inset-0 -z-10 rounded-2xl bg-gradient-to-b from-rose to-rose-deep"
                    style={{ boxShadow: "var(--shadow-rose)" }}
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <Icon size={20} strokeWidth={active ? 2.3 : 1.8} fill={active && href !== "/dating" ? "currentColor" : "none"} />
                {label}
              </Link>
            );
          })}
          <button
            onClick={toFriends}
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
