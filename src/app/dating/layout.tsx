"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Flame, Heart, Loader2, User } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { endStaleSession } from "@/lib/staleSession";
import { LocationGate } from "@/components/LocationGate";
import { TabIcon } from "@/components/TabIcon";
import { WorldToggle } from "@/components/WorldToggle";
import { RouteSkeleton, PendingFlag } from "@/components/RouteSkeleton";

const TABS = [
  { href: "/dating", label: "Discover", Icon: Flame, play: "flicker" as const },
  { href: "/dating/matches", label: "Matches", Icon: Heart, play: "beat" as const },
  { href: "/dating/profile", label: "You", Icon: User, play: "nod" as const },
];

export default function DatingLayout({ children }: { children: React.ReactNode }) {
  return (
    <LocationGate>
      <Shell>{children}</Shell>
    </LocationGate>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [pending, setPending] = useState(false); // a tab was tapped and its screen is still on the way
  const router = useRouter();
  // null while we check; "new" people go through /dating/join first, "paused" people see a resume screen
  const [status, setStatus] = useState<"new" | "on" | "paused" | null>(null);
  const [failed, setFailed] = useState(false); // the check itself failed: not the same as "new"
  const [tries, setTries] = useState(0);
  const off = status === "paused";
  const joining = path === "/dating/join";
  const [turning, setTurning] = useState(false);
  const [turnErr, setTurnErr] = useState("");
  useEffect(() => {
    fetch("/api/me/profile")
      .then((r) => {
        if (r.status === 401) {
          endStaleSession();
          return null;
        }
        if (!r.ok) throw new Error("profile");
        return r.json();
      })
      .then((d) => d && setStatus(d.datingStatus ?? "new"))
      .catch(() => setFailed(true));
  }, [path, tries]);
  useEffect(() => {
    if (status === "new" && !joining) router.replace("/dating/join");
  }, [status, joining, router]);

  async function turnOn() {
    if (turning) return;
    setTurning(true);
    setTurnErr("");
    const r = await fetch("/api/me/dating", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ off: false }) }).catch(() => null);
    setTurning(false);
    if (r?.ok) {
      haptic("success");
      setStatus("on");
    } else setTurnErr("Couldn't resume Dating. Try again.");
  }
  // a chat opened from here loads in the night theme (read by the chat skeleton)
  useEffect(() => {
    try {
      sessionStorage.setItem("spot:chat-world", "dating");
    } catch {}
  }, []);

  // the join steps stand on their own: no tabs, no switch, nothing to wander into
  if (joining) return <div className="relative z-10">{children}</div>;
  if (failed && (status === null || status === "new"))
    return (
      <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-8 text-center">
        <p className="text-[15px] text-ink-soft">Couldn&apos;t load Dating. Check your connection and try again.</p>
        <button onClick={() => { setFailed(false); setTries((n) => n + 1); }} className="press mt-5 h-11 rounded-full bg-rose px-6 text-[15px] font-semibold text-white">
          Try again
        </button>
      </main>
    );
  if (status === null || status === "new")
    return (
      <div className="relative z-10 grid min-h-dvh place-items-center">
        <Loader2 className="animate-spin text-rose" aria-label="Loading" />
      </div>
    );
  if (off)
    return (
      <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-8 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-rose-soft text-rose">
          <Heart size={26} />
        </span>
        <h1 className="mt-5 font-display text-[28px] font-semibold text-ink">Dating is paused</h1>
        <p className="mt-2 max-w-[30ch] text-[15px] text-ink-soft">You paused it in Settings, so you&apos;re hidden from Discover. Your matches are still here when you&apos;re back.</p>
        <button onClick={turnOn} disabled={turning} className="press mt-7 flex h-12 items-center gap-2 rounded-full bg-rose px-6 text-[15px] font-semibold text-white" style={{ boxShadow: "var(--shadow-rose)" }}>
          {turning && <Loader2 size={17} className="animate-spin" />} Resume Dating
        </button>
        {turnErr && (
          <p role="alert" className="mt-3 text-[13px] text-rose">
            {turnErr}
          </p>
        )}
        <Link href="/meet" className="press mt-3 px-4 py-2 text-[14px] font-semibold text-ink-soft">
          Back to Friends
        </Link>
      </main>
    );

  return (
    <div className="relative z-10 flex min-h-dvh flex-col">
      <header className="[view-transition-name:worldbar] sticky top-0 z-30 flex items-center bg-bg/85 px-4 backdrop-blur-xl pb-1.5 pt-[max(0.625rem,env(safe-area-inset-top))]">
        <WorldToggle world="dating" />
      </header>
      <main className="flex-1 pb-24">{pending ? <RouteSkeleton /> : children}</main>

      <nav data-tabbar className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        <div
          className="[view-transition-name:tabbar] isolate flex items-center justify-between rounded-[28px] border border-white/10 bg-surface/85 px-2 py-2 backdrop-blur-2xl"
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
                className={`press relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[12px] font-semibold transition-colors ${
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
        </div>
      </nav>
    </div>
  );
}
