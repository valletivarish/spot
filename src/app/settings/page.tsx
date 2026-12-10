"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Bell, Moon, Ban, LogOut, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";

type Blocked = { id: string; name: string; photo: string };

export default function Settings() {
  const router = useRouter();
  const [me, setMe] = useState<{ name: string; neighborhood: string } | null>(null);
  const [blocked, setBlocked] = useState<Blocked[] | null>(null);
  const [pushOn, setPushOn] = useState(true);
  const [quietOn, setQuietOn] = useState(true);

  useEffect(() => {
    fetch("/api/me/profile").then((r) => r.json()).then((d) => setMe({ name: d.name, neighborhood: d.neighborhood })).catch(() => {});
    fetch("/api/safety/block").then((r) => r.json()).then((d) => setBlocked(d.blocked ?? [])).catch(() => setBlocked([]));
  }, []);

  async function unblock(id: string) {
    setBlocked((cur) => cur?.filter((b) => b.id !== id) ?? cur);
    await fetch("/api/safety/block", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetId: id, action: "unblock" }) }).catch(() => {});
  }
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/");
  }

  return (
    <div className="theme-day min-h-dvh bg-bg text-ink">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-bg/85 px-4 py-3 backdrop-blur-xl pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button onClick={() => router.back()} className="press grid size-9 place-items-center rounded-full text-ink-soft" aria-label="Back"><ArrowLeft size={20} /></button>
        <h1 className="font-display text-xl font-semibold text-ink">Settings</h1>
      </header>

      <div className="stagger space-y-5 px-4 py-5">
        <section className="rounded-3xl border border-line bg-surface p-4" style={{ boxShadow: "var(--shadow-card)" }}>
          <p className="text-[13px] font-semibold text-ink-faint">Account</p>
          {me ? (
            <>
              <p className="mt-1.5 font-display text-lg font-semibold text-ink">{me.name || "You"}</p>
              <p className="text-[13px] text-ink-soft">{me.neighborhood}</p>
            </>
          ) : (
            <div className="mt-2.5 space-y-2" role="status" aria-label="Loading account">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-line bg-surface" style={{ boxShadow: "var(--shadow-card)" }}>
          <p className="px-4 pt-4 text-[13px] font-semibold text-ink-faint">Notifications</p>
          <Toggle label="Push notifications" Icon={Bell} on={pushOn} set={setPushOn} />
          <div className="mx-4 border-t border-line" />
          <Toggle label="Quiet hours (10pm to 8am)" Icon={Moon} on={quietOn} set={setQuietOn} />
        </section>

        <section className="rounded-3xl border border-line bg-surface p-4" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="flex items-center gap-2">
            <Ban size={15} className="text-ink-soft" />
            <p className="text-[13px] font-semibold text-ink-faint">Blocked accounts</p>
          </div>
          {blocked === null ? (
            <div className="mt-3 flex items-center gap-3" role="status" aria-label="Loading blocked accounts">
              <Skeleton className="size-9 rounded-full!" />
              <Skeleton className="h-3.5 w-32" />
            </div>
          ) : blocked.length === 0 ? (
            <p className="mt-2 text-[13px] text-ink-soft">You have not blocked anyone.</p>
          ) : (
            <div className="mt-2">
              <AnimatePresence initial={false}>
              {blocked.map((b) => (
                <motion.div
                  key={b.id}
                  exit={{ opacity: 0, height: 0, x: 24 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-3 overflow-hidden py-1"
                >
                  <img src={b.photo} alt="" className="size-9 rounded-full object-cover" />
                  <span className="flex-1 truncate text-[14px] font-semibold text-ink">{b.name}</span>
                  <button onClick={() => unblock(b.id)} className="press rounded-full border border-line-strong px-3 py-1.5 text-[12px] font-semibold text-ink-soft">Unblock</button>
                </motion.div>
              ))}
              </AnimatePresence>
            </div>
          )}
        </section>

        <div>
        <button onClick={logout} className="press flex w-full items-center justify-between rounded-3xl border border-line bg-surface px-4 py-4 text-[15px] font-semibold text-rose">
          <span className="flex items-center gap-2"><LogOut size={18} /> Log out</span>
          <ChevronRight size={18} className="text-ink-faint" />
        </button>
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, Icon, on, set }: { label: string; Icon: typeof Bell; on: boolean; set: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => set(!on)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
      <Icon size={17} className="text-ink-soft" />
      <span className="flex-1 text-[15px] font-medium text-ink">{label}</span>
      <span className={`flex h-6 w-10 rounded-full p-0.5 transition-colors duration-200 ${on ? "justify-end bg-mint" : "justify-start bg-line-strong"}`}>
        {/* layout spring slides the knob; it squashes slightly on press */}
        <motion.span
          layout
          whileTap={{ scaleX: 1.15 }}
          transition={{ type: "spring", duration: 0.3, bounce: 0.2 }}
          className="size-5 rounded-full bg-white"
          style={{ boxShadow: "var(--shadow-pop)" }}
        />
      </span>
    </button>
  );
}
