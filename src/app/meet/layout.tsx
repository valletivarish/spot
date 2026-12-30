"use client";

import { LocationGate } from "@/components/LocationGate";
import { DobGate } from "@/components/DobGate";
import Link from "next/link";
import { endStaleSession } from "@/lib/staleSession";
import { useCallback, useEffect, useRef, useState } from "react";
import { ProfileProvider, type MeetProfile } from "./profile";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Home, CalendarDays, Compass, Inbox, Users, Plus, Bell, Search } from "lucide-react";
import { haptic } from "@/lib/haptics";
import { growTo } from "@/lib/worldSwitch";
import { WorldToggle } from "@/components/WorldToggle";
import { AdStrip } from "@/components/AdStrip";
import { TabIcon } from "@/components/TabIcon";
import { RouteSkeleton, PendingFlag } from "@/components/RouteSkeleton";

// Five slots: four destinations and the centre "create" action.
// Plans also owns Groups; Nearby owns People, Vibes, Scout and Spotlight; Inbox owns Chats and activity.
const TABS = [
  { href: "/meet", label: "Home", Icon: Home, play: "hop" as const, match: (p: string) => p === "/meet" || p.startsWith("/meet/adda") },
  { href: "/meet/plans", label: "Plans", Icon: CalendarDays, play: "wiggle" as const, match: (p: string) => p.startsWith("/meet/plans") || p.startsWith("/meet/groups") },
  { href: "/meet/create", label: "Create", Icon: Plus, play: "hop" as const, match: (p: string) => p.startsWith("/meet/create"), center: true },
  {
    href: "/meet/nearby",
    label: "Nearby",
    Icon: Compass,
    play: "spin" as const,
    match: (p: string) => ["/meet/nearby", "/meet/people", "/meet/vibes", "/meet/scout", "/meet/spotlight"].some((r) => p.startsWith(r)),
  },
  { href: "/meet/chats", label: "Inbox", Icon: Inbox, play: "drop" as const, match: (p: string) => p.startsWith("/meet/chats") || p.startsWith("/meet/inbox") },
];

export default function MeetLayout({ children }: { children: React.ReactNode }) {
  return (
    <LocationGate>
      <Shell>{children}</Shell>
    </LocationGate>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  // One ad per screen, never two: Home, Plans and Nearby carry theirs in the list,
  // so the slim strip above the tab bar is only on Inbox (and can be closed for the visit).
  const showStrip = path === "/meet/chats";
  const router = useRouter();
  const [photo, setPhoto] = useState("");
  // the Friends | Dating switch only exists for people who joined Dating
  const [datingOff, setDatingOff] = useState(true);
  const [needsDob, setNeedsDob] = useState(false);
  const [unread, setUnread] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);
  const [profile, setProfile] = useState<MeetProfile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState(false); // a tab was tapped and its screen is still on the way

  useEffect(() => {
    fetch("/api/me/profile")
      .then((r) => {
        if (r.status === 401) {
          endStaleSession();
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (!d) return;
        setProfile(d);
        if (d?.photo) setPhoto(d.photo);
        setDatingOff(d?.datingStatus !== "on");
        setNeedsDob(Boolean(d?.needsDob));
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  // Unread badges: on arrival, when the app comes back into view, every minute, and on leaving the inbox.
  const refreshCounts = useCallback(() => {
    fetch("/api/me/notifications?count=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => typeof d?.unread === "number" && setUnread(d.unread))
      .catch(() => {});
    fetch("/api/meet/chats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => typeof d?.unread === "number" && setChatUnread(d.unread))
      .catch(() => {});
  }, []);
  useEffect(() => {
    refreshCounts();
    const t = setInterval(() => !document.hidden && refreshCounts(), 60000);
    const onVis = () => !document.hidden && refreshCounts();
    document.addEventListener("visibilitychange", onVis);
    addEventListener("focus", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
      removeEventListener("focus", onVis);
    };
  }, [refreshCounts]);
  const was = useRef(path);
  useEffect(() => {
    if (was.current !== path && was.current.startsWith("/meet/chats")) refreshCounts();
    was.current = path;
  }, [path, refreshCounts]);


  return (
    <ProfileProvider value={{ profile, loaded }}>
    <div className="theme-day relative z-10 flex min-h-dvh flex-col bg-bg text-ink">
      <header className="[view-transition-name:worldbar] sticky top-0 z-30 flex items-center justify-between bg-bg/92 px-3 py-2.5 min-[360px]:px-4 backdrop-blur-xl pt-[max(0.625rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2 min-[360px]:gap-2.5">
        <Link href="/meet/you" aria-label="Your profile" className="press shrink-0">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="You" className="size-8 shrink-0 rounded-full object-cover ring-2 ring-mint/40" />
          ) : (
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mint text-white">
              <Users size={15} strokeWidth={2.5} />
            </span>
          )}
        </Link>
        <WorldToggle world="meet" datingOff={datingOff} />
        </div>
        <div className="flex items-center gap-1.5 min-[360px]:gap-2">
          <Link
            href="/meet/search"
            aria-label="Search"
            className="press grid size-9 place-items-center rounded-full bg-surface text-ink-soft"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <Search size={17} />
          </Link>
          <Link
            href="/meet/chats?tab=activity"
            aria-label={unread ? `Activity, ${unread} unread` : "Activity"}
            className="press relative grid size-9 place-items-center rounded-full bg-surface text-ink-soft"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <Bell size={17} />
            {unread > 0 && (
              <span className="pop-in tnum absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose px-1 text-[10px] font-semibold text-white ring-2 ring-bg">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Link>
        </div>
      </header>

      <main className={`flex-1 ${showStrip ? "pb-40" : "pb-28"}`}>{pending ? <RouteSkeleton /> : children}</main>

      <nav data-tabbar className="[view-transition-name:tabbar] fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        {showStrip && <div className="mb-2">{<AdStrip />}</div>}
        <div
          className="isolate flex items-center justify-between rounded-[28px] border border-line bg-bg-2/95 px-2 py-2 backdrop-blur-xl"
          style={{ boxShadow: "var(--shadow-pop)" }}
        >
          {TABS.map(({ href, label, Icon, play, match, center }) => {
            const active = match(path);
            if (center)
              return (
                <Link key={href} href={href} aria-label="Start a plan"
                  onClick={(e) => {
                    haptic("tap", "open");
                    if (active) return;
                    e.preventDefault();
                    growTo(href, e.currentTarget.firstElementChild as HTMLElement, router, { bg: "#0a8447", glow: "rgba(255,255,255,0.22)", ink: "#ffffff", sub: "rgba(255,255,255,0.8)", word: "Start a plan", dim: "rgba(15,26,20,0.25)" });
                  }} className="flex flex-1 justify-center">
                  <span
                    className={`press group grid size-12 place-items-center rounded-2xl text-white transition-colors ${active ? "bg-mint-deep" : "bg-mint"}`}
                    style={{ boxShadow: "var(--shadow-mint)" }}
                  >
                    <Plus
                      size={24}
                      strokeWidth={2.5}
                      className={`transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:rotate-90 group-active:duration-150 motion-reduce:transition-none`}
                    />
                  </span>
                </Link>
              );
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={() => !active && haptic("tick", "tab")}
                className={`press relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition-colors ${
                  active ? "text-mint-deep" : "text-ink-faint"
                }`}
              >
                <PendingFlag onPending={setPending} />
                {active && (
                  <motion.span
                    layoutId="meet-tab"
                    className="absolute inset-0 -z-10 rounded-2xl bg-mint-soft"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <TabIcon Icon={Icon} active={active} play={play} strokeWidth={active ? 2.4 : 2} />
                {href === "/meet/chats" && chatUnread > 0 && <span className="absolute right-3 top-1.5 size-2 rounded-full bg-rose" aria-label="Unread chats" />}
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
      {needsDob && <DobGate onDone={() => setNeedsDob(false)} />}
    </div>
    </ProfileProvider>
  );
}
