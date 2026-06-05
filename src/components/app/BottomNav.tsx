"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Home, MapPin, Users, Store, Plus, PenLine, Radio, Camera, Loader2 } from "lucide-react";
import { useFlag } from "@/components/app/AppContext";
import { cn } from "@/lib/utils";

const spring = { type: "spring" as const, stiffness: 480, damping: 32 };

// The 3 pillars: Feed (public activities) · Plans (create/discover) · Groups (plan together) · Local (businesses)
const NAV = [
  { id: "feed", label: "Feed", icon: Home, href: "/" },
  { id: "plans", label: "Plans", icon: MapPin, href: "/spots" },
  { id: "groups", label: "Groups", icon: Users, href: "/groups" },
  { id: "local", label: "Local", icon: Store, href: "/business" },
];

const CREATE = [
  { href: "/create/spot", icon: MapPin, title: "Plan", hint: "A trip, game, movie or any meetup", tint: "bg-coral-soft text-coral-ink", flag: null },
  { href: "/create/post", icon: PenLine, title: "Post", hint: "Share something with your neighborhood", tint: "bg-amber-soft text-[#9a5a16]", flag: null },
  { href: "/create/group", icon: Users, title: "Group", hint: "Build a crew that plans together", tint: "bg-green-soft text-green-ink", flag: null },
  { href: "/create/vibe", icon: Radio, title: "Vibe", hint: "Start a live room", tint: "bg-orange-soft text-coral-ink", flag: "vibes" },
  { href: "/create/recap", icon: Camera, title: "Recap", hint: "Share a moment", tint: "bg-dusk-soft text-dusk", flag: "recaps" },
] as const;

export function BottomNav() {
  const path = usePathname();
  const [createOpen, setCreateOpen] = useState(false);
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  // The owner's marketing cockpit shows its own business nav instead.
  if (path.includes("/marketing")) return null;

  return (
    <>
      <CreateSheet open={createOpen} onClose={() => setCreateOpen(false)} />

      <nav className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[480px] px-3 pb-3">
        <div className="pointer-events-auto relative">
          <div className="flex items-stretch rounded-[26px] border border-line bg-surface py-1.5 pl-1.5 pr-[66px] shadow-[0_8px_30px_rgba(26,23,20,0.12)]">
            {NAV.map((item) => (
              <NavItem key={item.id} item={item} active={isActive(item.href)} />
            ))}
          </div>
          <motion.button
            aria-label="Create"
            onClick={() => setCreateOpen((o) => !o)}
            whileTap={{ scale: 0.86 }}
            transition={spring}
            className="absolute right-[7px] top-1/2 grid size-[52px] -translate-y-1/2 place-items-center rounded-full bg-coral text-white shadow-[0_6px_18px_rgba(255,90,60,0.5)]"
          >
            <motion.span animate={{ rotate: createOpen ? 135 : 0 }} transition={spring}>
              <Plus size={25} strokeWidth={2.6} />
            </motion.span>
          </motion.button>
        </div>
      </nav>
    </>
  );
}

function NavItem({ item, active }: { item: (typeof NAV)[number]; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={cn(
        "relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition-colors",
        active ? "text-coral" : "text-ink-faint"
      )}
    >
      {active && (
        <motion.span layoutId="navpill" transition={spring} className="absolute inset-x-1 inset-y-0.5 rounded-2xl bg-coral-soft" />
      )}
      <motion.span animate={{ scale: active ? 1.1 : 1, y: active ? -1 : 0 }} transition={spring} className="relative z-10">
        <Icon size={22} strokeWidth={active ? 2.5 : 2} />
      </motion.span>
      <span className="relative z-10">{item.label}</span>
    </Link>
  );
}

function CreateSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const vibesOn = useFlag("vibes");
  const recapsOn = useFlag("recaps");
  const items = CREATE.filter((o) => !o.flag || (o.flag === "vibes" ? vibesOn : o.flag === "recaps" ? recapsOn : true));
  const [loading, setLoading] = useState<(typeof CREATE)[number] | null>(null);

  function pick(opt: (typeof CREATE)[number]) {
    setLoading(opt);
    setTimeout(() => {
      router.push(opt.href);
      setTimeout(() => { onClose(); setLoading(null); }, 250);
    }, 620);
  }

  return (
    <AnimatePresence onExitComplete={() => setLoading(null)}>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button aria-label="Close" className="absolute inset-0 bg-black/55" onClick={onClose} />
          <motion.div
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={spring}
            className="relative z-10 w-full max-w-[480px] rounded-t-3xl border-t border-line bg-paper p-5 pb-8 safe-bottom"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong" />

            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center py-6">
                  <div className="relative grid size-16 place-items-center">
                    <motion.span
                      className="absolute inset-0 rounded-2xl bg-coral-soft"
                      animate={{ scale: [1, 1.18, 1], opacity: [0.7, 0.3, 0.7] }}
                      transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
                    />
                    <span className="relative grid size-12 place-items-center rounded-xl bg-coral text-white">
                      <loading.icon size={22} />
                    </span>
                  </div>
                  <p className="mt-4 flex items-center gap-2 font-display font-bold text-ink">
                    <Loader2 size={15} className="animate-spin text-coral" /> Opening {loading.title}…
                  </p>
                  <div className="mt-4 w-full max-w-[300px] space-y-2">
                    {[88, 64, 76].map((w, i) => (
                      <div key={i} className="skeleton h-3 rounded-full" style={{ width: `${w}%` }} />
                    ))}
                  </div>
                </motion.div>
              ) : (
                <motion.div key="menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <h2 className="mb-3 font-display text-lg font-extrabold text-ink">Create</h2>
                  <div className="space-y-2">
                    {items.map((opt, i) => {
                      const Icon = opt.icon;
                      return (
                        <motion.button
                          key={opt.href}
                          onClick={() => pick(opt)}
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.05, ...spring }}
                          whileTap={{ scale: 0.97 }}
                          className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left transition-colors hover:bg-surface-2"
                        >
                          <span className={cn("grid size-12 place-items-center rounded-xl", opt.tint)}>
                            <Icon size={22} />
                          </span>
                          <span className="flex-1">
                            <span className="block font-display font-bold text-ink">{opt.title}</span>
                            <span className="block text-xs text-ink-soft">{opt.hint}</span>
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
