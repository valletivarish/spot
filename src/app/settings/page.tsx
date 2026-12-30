"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { ArrowLeft, Bell, Ban, ChevronRight, Heart, Lock, LogOut, MapPin, ShieldCheck, Trash2, Loader2, Vibrate, Volume2 } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import { useDialog } from "@/components/useDialog";
import { haptic, hapticsEnabled, setHapticsEnabled, subscribeHaptics } from "@/lib/haptics";
import { setSoundEnabled, soundEnabled, subscribeSound } from "@/lib/sound";

type Blocked = { id: string; name: string; photo: string };
type Me = { name: string; neighborhood: string; city: string; photo: string; verified: boolean; privacy?: "public" | "private" | null; datingOff?: boolean; datingStatus?: "new" | "on" | "paused" };

export default function Settings() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [blocked, setBlocked] = useState<Blocked[] | null>(null);
  const hapticsOn = useSyncExternalStore(subscribeHaptics, hapticsEnabled, () => true);
  const soundOn = useSyncExternalStore(subscribeSound, soundEnabled, () => true);

  useEffect(() => {
    fetch("/api/me/profile").then((r) => r.json()).then((d) => setMe(d)).catch(() => {});
    fetch("/api/safety/block").then((r) => r.json()).then((d) => setBlocked(d.blocked ?? [])).catch(() => setBlocked([]));
  }, []);

  // one line at the top for anything that did not save; cleared by the next action
  const [err, setErr] = useState("");
  async function unblock(id: string) {
    const row = blocked?.find((b) => b.id === id);
    const at = blocked?.findIndex((b) => b.id === id) ?? 0;
    setErr("");
    setBlocked((cur) => cur?.filter((b) => b.id !== id) ?? cur);
    const r = await fetch("/api/safety/block", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetId: id, action: "unblock" }) }).catch(() => null);
    if (!r?.ok && row) {
      haptic("warning");
      setBlocked((cur) => (cur && !cur.some((b) => b.id === id) ? [...cur.slice(0, at), row, ...cur.slice(at)] : cur));
      setErr(`Couldn't unblock ${row.name.split(" ")[0]}. Try again.`);
    }
  }
  // Dating on/off lives on the account, so it follows you to other devices
  async function setDating(on: boolean) {
    if (!me) return;
    const before = me;
    setMe({ ...me, datingOff: !on, datingStatus: on ? "on" : "paused" });
    const r = await fetch("/api/me/dating", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ off: !on }) }).catch(() => null);
    if (!r?.ok) {
      setMe(before);
      setErr("Couldn't change that. Try again.");
    }
  }
  const [leaving, setLeaving] = useState(false);
  async function leaveDating() {
    if (!me) return;
    if (leavingNow) return;
    setLeavingNow(true);
    setErr("");
    const r = await fetch("/api/me/dating", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ leave: true }) }).catch(() => null);
    setLeavingNow(false);
    if (r?.ok) {
      setLeaving(false);
      haptic("success");
      setMe({ ...me, datingOff: true, datingStatus: "new" });
    } else {
      haptic("warning");
      const d = await r?.json().catch(() => null);
      setErr(d?.error || "Couldn't leave Dating. Try again.");
    }
  }
  const [leavingNow, setLeavingNow] = useState(false);

  async function setPrivate(on: boolean) {
    if (!me) return;
    const before = me;
    setMe({ ...me, privacy: on ? "private" : "public" });
    const r = await fetch("/api/me/privacy", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ privacy: on ? "private" : "public" }) }).catch(() => null);
    if (!r?.ok) {
      setMe(before);
      setErr("Couldn't change that. Try again.");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/welcome");
  }

  // "Log out everywhere" ends every session; "Delete account" removes the account for good
  const [out, setOut] = useState(false);
  async function logoutEverywhere() {
    if (out) return;
    setOut(true);
    setErr("");
    const r = await fetch("/api/auth/logout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ everywhere: true }) }).catch(() => null);
    if (!r?.ok) {
      setOut(false);
      haptic("warning");
      return setErr("Couldn't log you out everywhere. Try again.");
    }
    leave();
  }
  function leave() {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {}
    window.location.replace("/welcome");
  }
  const [deleting, setDeleting] = useState(false);
  const [typed, setTyped] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const [delErr, setDelErr] = useState("");
  const delBox = useDialog(() => !delBusy && setDeleting(false), deleting);
  async function deleteAccount() {
    if (delBusy || typed.trim() !== "DELETE") return;
    setDelBusy(true);
    setDelErr("");
    const r = await fetch("/api/me", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ confirm: "DELETE" }) }).catch(() => null);
    if (!r?.ok) {
      setDelBusy(false);
      haptic("warning");
      const d = await r?.json().catch(() => null);
      return setDelErr(d?.error || (r ? "Couldn't delete your account. Try again." : "You're offline. Try again when you're back."));
    }
    leave();
  }

  return (
    <main className="theme-day min-h-dvh bg-bg text-ink">
      <header className="sticky top-0 z-30 flex items-center bg-bg/85 px-2 py-2 backdrop-blur-xl pt-[max(0.5rem,env(safe-area-inset-top))]">
        <button onClick={() => router.back()} className="press grid size-10 place-items-center rounded-full text-ink" aria-label="Back"><ArrowLeft size={20} /></button>
      </header>

      <div className="px-4 pb-12">
        <h1 className="rise px-1 font-display text-[34px] font-semibold leading-tight text-ink">Settings</h1>
        {err && (
          <p role="alert" className="mt-3 rounded-2xl bg-surface px-4 py-3 text-[13px] text-rose-deep" style={{ boxShadow: "var(--shadow-card)" }}>
            {err}
          </p>
        )}

        <div className="stagger mt-4 space-y-7">
          {/* account card: the face first, like the system settings it echoes */}
          <section className="flex items-center gap-4 rounded-3xl bg-surface p-4" style={{ boxShadow: "var(--shadow-card)" }}>
            {me ? (
              <>
                <img src={me.photo} alt="" className="size-16 shrink-0 rounded-full object-cover ring-2 ring-mint/40 ring-offset-2 ring-offset-surface" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate font-display text-[22px] font-semibold leading-tight text-ink">
                    {me.name || "You"}
                    {me.verified && <ShieldCheck size={17} className="shrink-0 text-mint-deep" aria-label="Verified" />}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[13px] text-ink-soft">
                    <MapPin size={13} /> {[me.neighborhood, me.city].filter(Boolean).join(", ")}
                  </p>
                </div>
              </>
            ) : (
              <div className="flex flex-1 items-center gap-4" role="status" aria-label="Loading account">
                <Skeleton className="size-16 rounded-full!" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            )}
          </section>

          {me && (
            <Group title="Privacy">
              <Toggle
                label="Private account"
                hint={me.privacy === "public" ? "Public: anyone can follow you, and see posts you share with everyone" : "You approve who follows you. Only they and your friends see your posts"}
                Icon={Lock}
                tile="bg-ink"
                on={me.privacy !== "public"}
                set={setPrivate}
                last
              />
            </Group>
          )}

          {/* Dating is opt-in and kept out of the way: here is the only door, for people who look for it */}
          {me && (
            <Group title="Dating">
              {me.datingStatus === "new" || !me.datingStatus ? (
                <Link href="/dating/join" className="flex w-full items-center gap-3 py-3 pl-4 pr-3 text-left transition-colors active:bg-surface-2">
                  <Tile Icon={Heart} className="bg-rose" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold text-ink">Dating on Spot</span>
                    <span className="block text-[12.5px] leading-snug text-ink-faint">Optional and separate. Only people who join can see you there, and your friends won&apos;t know.</span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-ink-faint" />
                </Link>
              ) : (
                <>
                  <Toggle
                    label="Show me in Dating"
                    hint={me.datingOff ? "Paused: hidden from Discover. Matches and chats are kept" : "Your card is in Discover for people who joined Dating"}
                    Icon={Heart}
                    tile="bg-rose"
                    on={!me.datingOff}
                    set={setDating}
                  />
                  {leaving ? (
                    <div className="flex items-center gap-2 border-t border-line px-4 py-3">
                      <p className="flex-1 text-[13px] text-ink-soft">Leave Dating? You&apos;ll be out of Discover and the Dating side goes away.</p>
                      <button onClick={() => setLeaving(false)} className="press h-10 rounded-full px-3 text-[13px] font-semibold text-ink-soft">Cancel</button>
                      <button onClick={leaveDating} disabled={leavingNow} className="press inline-flex h-10 items-center gap-1.5 rounded-full bg-rose px-3 text-[13px] font-semibold text-white disabled:opacity-60">{leavingNow && <Loader2 size={13} className="animate-spin" />} Leave</button>
                    </div>
                  ) : (
                    <button onClick={() => setLeaving(true)} className="press w-full border-t border-line px-4 py-3 text-left text-[14px] font-semibold text-rose">
                      Leave Dating
                    </button>
                  )}
                </>
              )}
            </Group>
          )}

          <Group title="Feel">
            <Toggle label="Haptics" hint="A light buzz on phones that support it, when you join, like or switch" Icon={Vibrate} tile="bg-mint" on={hapticsOn} set={setHapticsEnabled} />
            <Toggle label="Sounds" hint="Soft sounds when you join, send or switch worlds" Icon={Volume2} tile="bg-[#e8833a]" on={soundOn} set={setSoundEnabled} last />
          </Group>

          <Group title="Blocked accounts">
            {blocked === null ? (
              <div className="flex items-center gap-3 px-4 py-3" role="status" aria-label="Loading blocked accounts">
                <Skeleton className="size-9 rounded-full!" />
                <Skeleton className="h-3.5 w-32" />
              </div>
            ) : blocked.length === 0 ? (
              <div className="flex items-center gap-3 px-4 py-3">
                <Tile Icon={Ban} className="bg-ink-faint" />
                <span className="text-[15px] text-ink-soft">You have not blocked anyone</span>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {blocked.map((b, k) => (
                  <motion.div
                    key={b.id}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="flex items-center gap-3 overflow-hidden pl-4 pr-3"
                  >
                    <img src={b.photo} alt="" className="size-9 shrink-0 rounded-full object-cover" />
                    <span className={`flex flex-1 items-center justify-between gap-3 py-2.5 ${k < blocked.length - 1 ? "border-b border-line" : ""}`}>
                      <span className="truncate text-[15px] font-medium text-ink">{b.name}</span>
                      <button onClick={() => unblock(b.id)} className="press h-10 shrink-0 rounded-full bg-surface-2 px-3.5 text-[13px] font-semibold text-ink">Unblock</button>
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </Group>

          <Group>
            <button onClick={logout} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-surface-2">
              <Tile Icon={LogOut} className="bg-rose-deep" />
              <span className="text-[15px] font-semibold text-rose-deep">Log out</span>
            </button>
            <button onClick={logoutEverywhere} disabled={out} className="flex w-full items-center gap-3 border-t border-line px-4 py-3 text-left transition-colors active:bg-surface-2 disabled:opacity-60">
              <Tile Icon={out ? Loader2 : LogOut} className="bg-rose-deep" />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-rose-deep">Log out everywhere</span>
                <span className="block text-[12px] text-ink-faint">Ends your sign-in on every phone and browser, including this one</span>
              </span>
            </button>
          </Group>

          <Group title="Danger zone">
            <button onClick={() => { setTyped(""); setDelErr(""); setDeleting(true); }} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-surface-2">
              <Tile Icon={Trash2} className="bg-rose-deep" />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold text-rose-deep">Delete account</span>
                <span className="block text-[12px] text-ink-faint">Removes your profile, posts, chats and matches for good</span>
              </span>
            </button>
          </Group>
        </div>
      </div>

      <AnimatePresence>
        {deleting && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => !delBusy && setDeleting(false)}
            className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end bg-bg/60 backdrop-blur-sm"
          >
            <motion.div
              ref={delBox}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-title"
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", duration: 0.35, bounce: 0.1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl border-t border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
              style={{ boxShadow: "var(--shadow-pop)" }}
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong" />
              <p id="delete-title" className="font-display text-[22px] font-semibold leading-tight text-ink">Delete your account?</p>
              <p className="mt-1.5 text-sm text-ink-soft">This removes your profile, photos, posts, plans you host, chats, matches and followers. It can&apos;t be undone, and you can&apos;t get any of it back. Messages you sent stay in other people&apos;s chats, under &ldquo;Deleted account&rdquo;.</p>
              <label htmlFor="delete-confirm" className="mt-4 block text-[13px] font-medium text-ink-soft">Type DELETE to confirm</label>
              <input
                id="delete-confirm"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="mt-1.5 h-11 w-full rounded-full border border-line-strong bg-bg-2 px-4 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-rose"
                placeholder="DELETE"
              />
              {delErr && <p role="alert" className="mt-2 text-[13px] text-rose-deep">{delErr}</p>}
              <button onClick={deleteAccount} disabled={delBusy || typed.trim() !== "DELETE"} className="press mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-rose-deep text-[15px] font-semibold text-white disabled:opacity-40">
                {delBusy && <Loader2 size={17} className="animate-spin" />} Delete my account
              </button>
              <button onClick={() => setDeleting(false)} disabled={delBusy} className="press mt-2 h-12 w-full rounded-full bg-bg-2 text-[15px] font-semibold text-ink-soft">Keep my account</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section>
      {title && <h2 className="mb-2 px-4 text-[13px] font-medium text-ink-faint">{title}</h2>}
      <div className="overflow-hidden rounded-[20px] bg-surface" style={{ boxShadow: "var(--shadow-card)" }}>{children}</div>
    </section>
  );
}

function Tile({ Icon, className }: { Icon: typeof Bell; className: string }) {
  return (
    <span className={`grid size-[30px] shrink-0 place-items-center rounded-[9px] text-white ${className}`}>
      <Icon size={16} />
    </span>
  );
}

function Toggle({ label, hint, Icon, tile, on, set, last }: { label: string; hint: string; Icon: typeof Bell; tile: string; on: boolean; set: (v: boolean) => void; last?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => {
        set(!on);
        haptic("tick", "tick"); // after set: turning a feel on confirms with a tick, turning it off stays silent
      }}
      className="group flex w-full items-center gap-3 pl-4 pr-3 text-left transition-colors active:bg-surface-2"
    >
      <Tile Icon={Icon} className={tile} />
      <span className={`flex flex-1 items-center gap-3 py-3 ${last ? "" : "border-b border-line"}`}>
        <span className="flex-1">
          <span className="block text-[15px] font-medium text-ink">{label}</span>
          <span className="block text-[12px] text-ink-faint">{hint}</span>
        </span>
        <span className={`flex h-[31px] w-[51px] shrink-0 rounded-full p-[2px] transition-colors duration-200 ${on ? "justify-end bg-mint" : "justify-start bg-line-strong"}`}>
          {/* layout spring slides the knob; it stretches toward travel while pressed, like iOS */}
          <motion.span
            layout
            transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.32, bounce: 0.22 }}
            className="h-[27px] w-[27px] rounded-full bg-white transition-[width] duration-150 group-active:w-[34px] motion-reduce:transition-none"
            style={{ boxShadow: "0 3px 8px rgba(0,0,0,0.15), 0 1px 1px rgba(0,0,0,0.16)" }}
          />
        </span>
      </span>
    </button>
  );
}
