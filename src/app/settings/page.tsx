"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Bell, Ban, LogOut, ChevronRight } from "lucide-react";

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
        <button onClick={() => router.back()} className="press grid size-9 place-items-center rounded-full text-ink-soft"><ArrowLeft size={20} /></button>
        <h1 className="font-display text-xl font-semibold text-ink">Settings</h1>
      </header>

      <div className="space-y-5 px-4 py-5">
        {me && (
          <section className="rounded-3xl border border-line bg-surface p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-faint">Account</p>
            <p className="mt-1.5 font-display text-lg font-semibold text-ink">{me.name || "You"}</p>
            <p className="text-[13px] text-ink-soft">{me.neighborhood}</p>
          </section>
        )}

        <section className="rounded-3xl border border-line bg-surface">
          <p className="px-4 pt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-ink-faint">Notifications</p>
          <Toggle label="Push notifications" Icon={Bell} on={pushOn} set={setPushOn} />
          <div className="mx-4 border-t border-line" />
          <Toggle label="Quiet hours (10pm to 8am)" Icon={Bell} on={quietOn} set={setQuietOn} />
        </section>

        <section className="rounded-3xl border border-line bg-surface p-4">
          <div className="flex items-center gap-2">
            <Ban size={15} className="text-ink-soft" />
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-faint">Blocked accounts</p>
          </div>
          {blocked === null ? (
            <div className="grid place-items-center py-6"><Loader2 className="animate-spin text-mint" size={18} /></div>
          ) : blocked.length === 0 ? (
            <p className="mt-2 text-[13px] text-ink-soft">You have not blocked anyone.</p>
          ) : (
            <div className="mt-2 space-y-2">
              {blocked.map((b) => (
                <div key={b.id} className="flex items-center gap-3">
                  <img src={b.photo} alt="" className="size-9 rounded-full object-cover" />
                  <span className="flex-1 truncate text-[14px] font-semibold text-ink">{b.name}</span>
                  <button onClick={() => unblock(b.id)} className="press rounded-full border border-line-strong px-3 py-1.5 text-[12px] font-bold text-ink-soft">Unblock</button>
                </div>
              ))}
            </div>
          )}
        </section>

        <button onClick={logout} className="press flex w-full items-center justify-between rounded-3xl border border-line bg-surface px-4 py-4 text-[15px] font-semibold text-rose">
          <span className="flex items-center gap-2"><LogOut size={18} /> Log out</span>
          <ChevronRight size={18} className="text-ink-faint" />
        </button>
      </div>
    </div>
  );
}

function Toggle({ label, Icon, on, set }: { label: string; Icon: typeof Bell; on: boolean; set: (v: boolean) => void }) {
  return (
    <button onClick={() => set(!on)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
      <Icon size={17} className="text-ink-soft" />
      <span className="flex-1 text-[15px] font-medium text-ink">{label}</span>
      <span className={`grid h-6 w-10 rounded-full p-0.5 transition-colors ${on ? "bg-mint" : "bg-surface-2"}`}>
        <span className={`size-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-4" : ""}`} />
      </span>
    </button>
  );
}
