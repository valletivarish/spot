"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Home, MapPin, Users, MessageCircle, Plus, PenLine, Radio, Camera, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const spring = { type: "spring" as const, stiffness: 480, damping: 32 };

const NAV = [
  { id: "home", label: "Home", icon: Home, href: "/" },
  { id: "spots", label: "Spots", icon: MapPin, href: "/spots" },
  { id: "groups", label: "Groups", icon: Users, href: "/groups" },
  { id: "chats", label: "Chats", icon: MessageCircle, href: "/chats" },
];

const CREATE = [
  { href: "/create/spot", icon: MapPin, title: "Spot", hint: "Plan a real-world activity", tint: "bg-coral-soft text-coral-ink" },
  { href: "/create/post", icon: PenLine, title: "Post", hint: "Share something local", tint: "bg-amber-soft text-[#9a5a16]" },
  { href: "/create/vibe", icon: Radio, title: "Vibe", hint: "Start a live room", tint: "bg-orange-soft text-coral-ink" },
  { href: "/create/group", icon: Users, title: "Group", hint: "Build a community", tint: "bg-green-soft text-green-ink" },
  { href: "/create/recap", icon: Camera, title: "Recap", hint: "Share a moment", tint: "bg-dusk-soft text-dusk" },
];

export function BottomNav() {
  const path = usePathname();
  const [createOpen, setCreateOpen] = useState(false);
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <>
      <CreateSheet open={createOpen} onClose={() => setCreateOpen(false)} />

      <nav className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto flex w-full max-w-[480px] justify-center px-3 pb-3">
        <div className="pointer-events-auto relative flex w-full items-stretch justify-between rounded-[26px] border border-line bg-surface px-2 py-1.5 shadow-[0_8px_30px_rgba(26,23,20,0.12)]">
          {NAV.slice(0, 2).map((item) => <NavItem key={item.id} item={item} active={isActive(item.href)} />)}

          {/* center raised action */}
          <div className="relative flex w-16 shrink-0 items-center justify-center">
            <motion.button
              aria-label="Create"
              onClick={() => setCreateOpen((o) => !o)}
              whileTap={{ scale: 0.88 }}
              transition={spring}
              className="absolute -top-5 grid size-14 place-items-center rounded-full bg-coral text-white shadow-[0_8px_20px_rgba(255,90,60,0.45)] ring-4 ring-paper"
            >
              <motion.span animate={{ rotate: createOpen ? 135 : 0 }} transition={spring}>
                <Plus size={26} strokeWidth={2.6} />
              </motion.span>
            </motion.button>
            <span className="mt-7 text-[11px] font-semibold text-ink-faint">Create</span>
          </div>

          {NAV.slice(2).map((item) => <NavItem key={item.id} item={item} active={isActive(item.href)} />)}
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
  const [loading, setLoading] = useState<(typeof CREATE)[number] | null>(null);

  function pick(opt: (typeof CREATE)[number]) {
    setLoading(opt);
    // brief, intentional "opening the form" animation rather than an abrupt jump
    setTimeout(() => {
      router.push(opt.href);
      setTimeout(() => { onClose(); setLoading(null); }, 250);
    }, 620);
  }

  return (
    <AnimatePresence onExitComplete={() => setLoading(null)}>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button aria-label="Close" className="absolute inset-0 bg-ink/40" onClick={onClose} />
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
                    {CREATE.map((opt, i) => {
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
