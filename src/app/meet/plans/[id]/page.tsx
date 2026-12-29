"use client";

import Link from "next/link";
import { LikeBurst } from "@/components/LikeBurst";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, MapPin, CalendarDays, Check, CalendarX, Link2, Send, Share2, Users, Gauge, UsersRound, ArrowUpRight, CalendarClock, Loader2, ChevronRight, Lock, MapPinCheck, Megaphone, MessagesSquare, ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import { Tick, WhenChip } from "@/components/ui";
import { haptic } from "@/lib/haptics";
import { planLink, shareText, whatsappHref } from "@/lib/share";
import { plansCache } from "../cache";
import { Oops, errorOf, useOops } from "../oops";
import { RetryCard } from "@/components/RetryCard";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import { useDialog } from "@/components/useDialog";

type Person = { id: string; name: string; photo: string; friend?: boolean };
type Detail = {
  id: string;
  title: string;
  category: string;
  neighborhood: string;
  venue: string;
  startAt: string;
  durationMins: number;
  skillLevel: string;
  womenOnly: boolean;
  recurring: boolean;
  capacity: number;
  going: number;
  spotsLeft: number;
  imIn: boolean;
  shareable: boolean;
  cover: string;
  description: string;
  lat: number | null;
  lng: number | null;
  host: Person | null;
  group: { id: string; name: string } | null;
  attendees: Person[];
  friendsGoing: string | null;
  joinBlock: "full" | "women" | "started" | "ended" | "clash" | null;
  joinReason?: string | null;
  clash: { id: string; title: string; startAt: string; durationMins: number } | null;
  isHost: boolean;
  chatMode: "everyone" | "host" | "off";
  chatCount: number;
  checkin: { window: "early" | "open" | "over"; mine: { at: string; confirmed: boolean } | null; here: number; hereIds: string[] };
};

const BLOCKED: Record<string, string> = { full: "Plan is full", women: "Women only", started: "Already started", ended: "Plan has ended", clash: "Time clash" };

const EASE = [0.16, 1, 0.3, 1] as const;
const MAX_FACES = 12;

function clock(d: Date) {
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase();
}

/** Seconds until `start`, ticking every second while the tab is visible. Null when over 24h away or started. */
function useCountdown(start?: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!start) return;
    const id = setInterval(() => !document.hidden && setNow(Date.now()), 1000);
    const wake = () => setNow(Date.now());
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [start]);
  if (!start) return null;
  const s = Math.floor((+new Date(start) - now) / 1000);
  return s > 0 && s < 86400 ? s : null;
}

export default function PlanDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [p, setP] = useState<Detail | null | "missing" | "cancelled" | "failed">(null);
  const [asking, setAsking] = useState(false);
  const [whyNot, setWhyNot] = useState("");
  const [busy, setBusy] = useState(false);
  const [cheer, setCheer] = useState(0);
  const [shared, setShared] = useState(false);
  const [msg, oops] = useOops();
  const [nowMs] = useState(() => Date.now());
  const left = useCountdown(p && typeof p !== "string" ? p.startAt : undefined);

  // 404 is missing, 410 is cancelled; any other failure keeps what is on screen (or offers a retry)
  const load = useCallback(
    () =>
      fetch(`/api/meet/plans/${id}`)
        .then(async (r) => {
          if (r.status === 410) return setP("cancelled");
          if (r.status === 404) return setP("missing");
          if (!r.ok) throw new Error();
          setP(await r.json());
        })
        .catch(() => setP((cur) => (cur === null || cur === "failed" ? "failed" : cur))),
    [id],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function toggle() {
    if (!p || typeof p === "string" || busy) return;
    setBusy(true);
    const before = p;
    const next = !p.imIn;
    if (next && p.joinBlock === "women") {
      // can't join: ask the server for its reason and keep it on screen
      const r = await fetch(`/api/meet/plans/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "in" }) }).catch(() => null);
      setWhyNot(r ? await errorOf(r, "You can't join this plan right now.", 220) : "Couldn't check. Try again.");
      setBusy(false);
      return;
    }
    haptic(next ? "success" : "tick");
    if (next) setCheer((n) => n + 1);
    setP({
      ...p,
      imIn: next,
      going: p.going + (next ? 1 : -1),
      spotsLeft: Math.max(0, p.spotsLeft + (next ? -1 : 1)),
    });
    const fail = next ? "Couldn't save your spot. Try again." : "Couldn't drop out. Try again.";
    try {
      const r = await fetch(`/api/meet/plans/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: next ? "in" : "out" }),
      });
      if (!r.ok) {
        setP(before);
        oops(await errorOf(r, fail, 200));
      }
      await load(); // pulls the real attendee list so your face slides into (or out of) the grid
    } catch {
      setP(before);
      oops(fail);
    } finally {
      setBusy(false);
    }
  }

  // Leaving the plan that clashes is a deliberate step; after it, this plan's button opens up.
  const [leaving, setLeaving] = useState(false);
  async function leaveClash() {
    if (!p || typeof p === "string" || !p.clash) return;
    haptic("tick");
    setLeaving(true);
    try {
      const r = await fetch(`/api/meet/plans/${p.clash.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "out" }),
      });
      if (!r.ok) oops(await errorOf(r, "Couldn't leave that plan. Try again."));
      plansCache.plans = null; // the Plans lists change too
      await load();
    } catch {
      oops("Couldn't leave that plan. Try again.");
    } finally {
      setLeaving(false);
    }
  }

  async function cancelPlan() {
    const r = await fetch(`/api/meet/plans/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "cancel" }) }).catch(() => null);
    if (!r) return "Couldn't cancel. Check your connection and try again.";
    if (!r.ok && r.status !== 410) return errorOf(r, "Couldn't cancel the plan. Try again.", 160);
    plansCache.plans = null;
    haptic("success");
    setAsking(false);
    setP("cancelled");
    return null;
  }

  const [sharing, setSharing] = useState(false);
  function share() {
    if (!p || typeof p === "string") return;
    haptic("tap");
    setSharing(true);
  }
  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setShared(true);
      setTimeout(() => setShared(false), 1600);
    } catch {}
  }

  const back = (
    <button
      onClick={() => router.back()}
      aria-label="Back"
      className="press grid size-10 place-items-center rounded-full bg-black/25 text-white backdrop-blur-md"
    >
      <ArrowLeft size={19} />
    </button>
  );

  if (p === null) {
    // title and photo from the Plans list while the rest loads
    const seen = plansCache.plans?.find((x) => x.id === id);
    return (
      <div role="status" aria-label="Loading plan">
        {seen ? (
          <div className="relative h-[45vh] min-h-[320px] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={seen.cover} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-bg via-bg/75 to-transparent" />
            <div className="absolute inset-x-4 top-3">{back}</div>
            <div className="absolute inset-x-4 bottom-1">
              <WhenChip start={seen.startAt} durationMins={seen.durationMins} />
              <h1 className="mt-2.5 font-display text-[32px] font-semibold leading-[1.05] tracking-tight text-ink text-balance">{seen.title}</h1>
            </div>
          </div>
        ) : (
          <Skeleton className="h-[45vh] w-full rounded-none" />
        )}
        <div className={`space-y-3 px-4 ${seen ? "pt-4" : "-mt-10"}`}>
          {!seen && <Skeleton className="h-6 w-24 rounded-full" />}
          {!seen && <Skeleton className="h-9 w-3/4" />}
          <Skeleton className="mt-4 h-48 w-full rounded-3xl" />
        </div>
      </div>
    );
  }

  if (typeof p === "string") {
    return (
      <div className="px-4 pt-3">
        <button
          onClick={() => router.back()}
          aria-label="Back"
          className="press grid size-10 place-items-center rounded-full bg-surface text-ink-soft"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <ArrowLeft size={18} />
        </button>
        {p === "failed" ? (
          <div className="mt-10">
            <RetryCard title="Couldn't load this plan" className="mx-0" onRetry={() => { setP(null); load(); }} />
          </div>
        ) : (
          <div className="pop-in mt-10 flex flex-col items-center px-6 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-surface-2 text-ink-soft">
              <CalendarX size={26} />
            </span>
            <p className="mt-4 max-w-[28ch] text-[15px] text-ink-soft">{p === "cancelled" ? "This plan was cancelled." : "We couldn't find this plan. It may have been removed or isn't open to you."}</p>
            <Link href="/meet/plans" className="press mt-5 rounded-full bg-mint px-5 py-2.5 text-[14px] font-semibold text-white">
              See other plans
            </Link>
          </div>
        )}
      </div>
    );
  }

  const start = new Date(p.startAt);
  const end = new Date(+start + p.durationMins * 6e4);
  // can't join (full, women only, started or ended); you can always drop out of a plan you're in
  const blocked = p.imIn ? null : (p.joinBlock ?? (p.spotsLeft === 0 ? "full" : null));
  const full = blocked !== null;
  const fill = p.capacity ? Math.min(1, p.going / p.capacity) : 0;
  const faces = p.attendees.slice(0, MAX_FACES);
  const extra = p.going - faces.length;
  const mapHref =
    p.lat != null && p.lng != null
      ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.venue} ${p.neighborhood}`)}`;
  const dateLong = start.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="pb-20">
      <Oops msg={msg} />
      {/* immersive hero: the photo fades into the page and the title sits on its lower edge */}
      <div className="relative h-[45vh] min-h-[320px] overflow-hidden">
        <motion.img
          src={p.cover}
          alt=""
          initial={{ opacity: 0, scale: reduce ? 1 : 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/45 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-bg via-bg/75 to-transparent" />
        <div className="absolute inset-x-4 top-3 flex items-center justify-between">
          {back}
          {p.shareable && (
            <button
              onClick={share}
              aria-label={shared ? "Link copied" : "Share plan"}
              className="press grid size-10 place-items-center rounded-full bg-black/25 text-white backdrop-blur-md"
            >
              {shared ? <Check size={18} strokeWidth={3} /> : <Share2 size={18} />}
            </button>
          )}
        </div>
        <div className="rise absolute inset-x-4 bottom-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <WhenChip start={p.startAt} durationMins={p.durationMins} />
            <span className="rounded-full bg-surface/80 px-2.5 py-1 text-[12px] font-semibold text-ink-soft backdrop-blur">{p.category}</span>
            {p.recurring && <span className="rounded-full bg-surface/80 px-2.5 py-1 text-[12px] font-semibold text-ink-soft backdrop-blur">Weekly</span>}
            {p.womenOnly && <span className="rounded-full bg-rose-soft px-2.5 py-1 text-[12px] font-semibold text-rose">Women only</span>}
          </div>
          <h1 className="mt-2.5 font-display text-[32px] font-semibold leading-[1.05] tracking-tight text-ink text-balance">{p.title}</h1>
        </div>
      </div>

      <div className="stagger px-4">
        {left !== null && <Countdown secs={left} />}

        {blocked === "clash" && p.clash && (
          <ClashCard clash={p.clash} leaving={leaving} onLeave={leaveClash} />
        )}

        <AnimatePresence initial={false}>
          {p.imIn && (
            <motion.div
              key="ticket"
              initial={{ opacity: 0, y: reduce ? 0 : 12, scale: reduce ? 1 : 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: reduce ? 1 : 0.97, transition: { duration: 0.15 } }}
              transition={{ type: "spring", duration: 0.5, bounce: 0.2 }}
              style={{ animation: "none" }}
            >
              <Ticket p={p} start={start} end={end} />
            </motion.div>
          )}
        </AnimatePresence>

        <CheckinCard p={p} onDone={(mine) => setP({ ...p, checkin: { ...p.checkin, mine, here: p.checkin.here + 1 } })} />
        {p.womenOnly && (
          <div className="mt-4 flex items-start gap-3 rounded-3xl border border-rose/20 bg-rose-soft/60 p-4">
            <ShieldCheck size={20} className="mt-0.5 shrink-0 text-rose" />
            <div className="text-[13.5px] leading-snug text-ink">
              <p className="font-semibold">A women-only plan</p>
              <p className="mt-0.5 text-ink-soft">Only women can join. Meet somewhere public, share the plan with someone you trust, and report anything that feels off in the chat.</p>
            </div>
          </div>
        )}
        {(whyNot || (blocked === "women" && p.joinReason)) && (
          <p role="status" className="mt-4 rounded-3xl border border-rose/20 bg-rose-soft/60 p-4 text-[13.5px] leading-snug text-ink">{whyNot || p.joinReason}</p>
        )}
        {p.shareable && (p.imIn || p.isHost) && blocked !== "ended" && (
          <button onClick={share} className="press mt-4 flex w-full items-center gap-3 rounded-3xl border border-line bg-surface p-4 text-left" style={{ boxShadow: "var(--shadow-card)" }}>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#25d366] text-white">
              <Send size={17} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ink">Bring a friend</span>
              <span className="block text-[13px] text-ink-soft">Send the plan on WhatsApp. It opens even if they&apos;re not on Spot.</span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-ink-faint" />
          </button>
        )}
        <ChatEntry p={p} />

        <div className="mt-4 divide-y divide-line rounded-3xl bg-surface px-4" style={{ boxShadow: "var(--shadow-card)" }}>
          <Fact Icon={CalendarDays} label={dateLong} sub={`${clock(start)} to ${clock(end)} · ${p.durationMins} min`} />
          <Fact
            Icon={MapPin}
            label={p.venue || p.neighborhood}
            sub={p.venue ? p.neighborhood : undefined}
            action={
              <a
                href={mapHref}
                target="_blank"
                rel="noreferrer"
                className="press flex h-9 items-center gap-1 rounded-full bg-mint-soft px-3 text-[12.5px] font-semibold text-mint-deep"
              >
                Map <ArrowUpRight size={14} />
              </a>
            }
          />
          {p.host && (
            <div className="flex items-center gap-3 py-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.host.photo} alt="" loading="lazy" decoding="async" className="size-10 shrink-0 rounded-full object-cover" />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-ink">{p.host.name}</p>
                <p className="text-[12.5px] text-ink-faint">Hosting this plan</p>
              </div>
            </div>
          )}
          <div className="py-3.5">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint-soft text-mint-deep">
                <Users size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-ink">
                  <Tick n={p.going} /> going <span className="font-normal text-ink-faint">of {p.capacity}</span>
                </p>
                <p className={`text-[12.5px] ${p.spotsLeft <= 2 ? "font-semibold text-[#9a4506]" : "text-ink-faint"}`}>
                  {p.spotsLeft === 0 ? "No spots left" : (
                    <>
                      <Tick n={p.spotsLeft} /> {p.spotsLeft === 1 ? "spot" : "spots"} left
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="ml-[52px] mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <motion.div
                className="h-full origin-left rounded-full bg-mint"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: fill }}
                transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
              />
            </div>
          </div>
          <Fact Icon={Gauge} label={p.skillLevel.replace("-", " ")} sub="Level" capitalize />
          {p.group && (
            <Link href={`/meet/groups/${p.group.id}`} className="press flex items-center gap-3 py-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint-soft text-mint-deep">
                <UsersRound size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-ink">{p.group.name}</p>
                <p className="text-[12.5px] text-ink-faint">A weekly session of this group</p>
              </div>
              <ArrowUpRight size={16} className="text-ink-faint" />
            </Link>
          )}
        </div>

        {p.description && <p className="mt-5 px-1 text-[15px] leading-relaxed text-ink-soft">{p.description}</p>}

        <section className="mt-7">
          <div className="mb-3 flex items-baseline justify-between px-1">
            <h2 className="font-display text-[22px] font-semibold leading-none text-ink">Who&apos;s going</h2>
            <span className="text-[13px] text-ink-faint">
              <Tick n={p.going} /> people
            </span>
          </div>
          {p.friendsGoing && (
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-mint-soft px-3 py-1.5 text-[13px] font-semibold text-mint-deep">
              <UsersRound size={14} /> {p.friendsGoing}
            </p>
          )}
          {faces.length === 0 ? (
            <p className="px-1 text-[14px] text-ink-soft">Nobody yet. Be the first in.</p>
          ) : (
            <div className="grid grid-cols-4 gap-x-3 gap-y-4">
              <AnimatePresence initial={false} mode="popLayout">
                {faces.map((a) => (
                  <motion.div
                    key={a.id}
                    layout={!reduce}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
                    className="text-center"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={a.photo}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={`mx-auto size-16 rounded-full object-cover ${a.id === p.host?.id || a.friend ? "ring-2 ring-mint ring-offset-2 ring-offset-bg" : ""}`}
                    />
                    <p className={`mt-1.5 truncate text-[12px] font-medium ${a.friend ? "text-mint-deep" : "text-ink-soft"}`}>{a.name.split(" ")[0]}</p>
                    {(a.id === p.host?.id || a.friend) && (
                      <p className="text-[11px] font-semibold text-ink-faint">{a.id === p.host?.id ? "Host" : "Friend"}</p>
                    )}
                  </motion.div>
                ))}
                {extra > 0 && (
                  <motion.div key="extra" layout={!reduce} className="text-center">
                    <span className="tnum mx-auto grid size-16 place-items-center rounded-full bg-surface-2 text-[14px] font-semibold text-ink-soft">
                      +{extra}
                    </span>
                    <p className="mt-1.5 text-[12px] text-ink-faint">more</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </section>
      </div>

      {/* RSVP pill, pinned just above the tab bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+80px)] z-30 mx-auto max-w-[440px] px-4">
        <div
          className="pointer-events-auto flex items-center gap-3 rounded-full border border-line bg-bg-2/90 py-2 pl-5 pr-2 backdrop-blur-xl"
          style={{ boxShadow: "var(--shadow-pop)" }}
        >
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[14px] font-semibold text-ink">
              {p.spotsLeft === 0 ? `${p.going} of ${p.capacity} going` : (
                <>
                  <Tick n={p.spotsLeft} /> {p.spotsLeft === 1 ? "spot" : "spots"} left
                </>
              )}
            </p>
            <p className="text-[12px] text-ink-faint">{start.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}, {clock(start)}</p>
          </div>
          {p.isHost && blocked !== "ended" && end.getTime() > nowMs ? (
            <button
              onClick={() => setAsking(true)}
              className="press flex h-12 min-w-[116px] px-4 min-[360px]:min-w-[152px] min-[360px]:px-5 items-center justify-center rounded-full bg-rose-soft text-[15px] font-semibold text-rose"
            >
              Cancel plan
            </button>
          ) : (
          <motion.button
            onClick={toggle}
            disabled={busy || (full && !(blocked === "women" && !p.joinReason && !whyNot))}
            aria-pressed={p.imIn}
            whileTap={reduce ? undefined : { scale: 0.97 }}
            className={`relative flex h-12 min-w-[116px] px-4 min-[360px]:min-w-[152px] min-[360px]:px-5 items-center justify-center overflow-hidden rounded-full text-[15px] font-semibold transition-[background-color,color,box-shadow] duration-300 disabled:cursor-default ${
              p.imIn ? "bg-mint-soft text-mint-deep" : full ? "bg-surface-2 text-ink-faint" : "bg-mint text-white"
            }`}
            style={{ boxShadow: p.imIn || full ? "none" : "var(--shadow-mint)" }}
          >
            {/* joining: a mint wash sweeps across from the tap, then a small burst */}
            {cheer > 0 && p.imIn && !reduce && (
              <motion.span
                key={`wash-${cheer}`}
                aria-hidden
                className="absolute inset-0 rounded-full bg-mint"
                initial={{ clipPath: "circle(0% at 50% 50%)", opacity: 0.9 }}
                animate={{ clipPath: "circle(75% at 50% 50%)", opacity: 0 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              />
            )}
            {cheer > 0 && p.imIn && !reduce && (
              <span key={`burst-${cheer}`} className="absolute left-7 top-1/2">
                <LikeBurst color="var(--mint)" />
              </span>
            )}
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={p.imIn ? "in" : blocked ?? "out"}
                initial={{ opacity: 0, y: reduce ? 0 : 14, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: reduce ? 0 : -14, filter: "blur(4px)", transition: { duration: 0.15 } }}
                transition={{ duration: 0.28, ease: EASE }}
                className="flex items-center gap-1.5"
              >
                {p.imIn ? (
                  <>
                    <motion.span
                      initial={{ scale: reduce ? 1 : 0.5, rotate: reduce ? 0 : -30 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", duration: 0.45, bounce: 0.5, delay: 0.05 }}
                      className="grid size-5 place-items-center rounded-full bg-mint text-white"
                    >
                      <Check size={13} strokeWidth={3} />
                    </motion.span>
                    You&apos;re in
                  </>
                ) : blocked ? (
                  BLOCKED[blocked]
                ) : (
                  "Save my spot"
                )}
              </motion.span>
            </AnimatePresence>
          </motion.button>
          )}
        </div>
      </div>
      <AnimatePresence>
        {asking && (
          <ConfirmSheet
            title="Cancel this plan?"
            body={`Everyone going (${Math.max(0, p.going - (p.imIn ? 1 : 0))} besides you) is told it's off. This can't be undone.`}
            confirm="Cancel plan"
            keep="Keep plan"
            onClose={() => setAsking(false)}
            onConfirm={cancelPlan}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {sharing && (
          <ShareSheet
            p={p}
            copied={shared}
            onCopy={copyLink}
            onClose={() => setSharing(false)}
            when={`${start.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}, ${start.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/** WhatsApp first (that's where plans get made in India), then copy, then the phone's own share sheet. */
function ShareSheet({ p, when, copied, onCopy, onClose }: { p: Detail; when: string; copied: boolean; onCopy: (url: string) => void; onClose: () => void }) {
  const box = useDialog(onClose);
  const url = planLink(window.location.origin, p.id);
  const text = shareText({ title: p.title, when, where: p.venue || p.neighborhood }, url);
  return (
    <>
      <motion.button key="share-scrim" aria-label="Close" className="fixed inset-0 z-40 bg-black/35" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        key="share-sheet"
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label="Share this plan"
        className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[440px] rounded-t-[28px] bg-bg px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", duration: 0.4, bounce: 0.1 }}
      >
        <span aria-hidden className="mx-auto mb-3 block h-1 w-10 rounded-full bg-line-strong" />
        <h2 className="px-1 font-display text-[20px] font-semibold text-ink">Invite someone</h2>
        <p className="mt-1 rounded-2xl bg-surface-2 px-3.5 py-2.5 text-[13.5px] text-ink-soft">{text}</p>
        <div className="mt-3 space-y-2">
          <a href={whatsappHref(text)} target="_blank" rel="noopener noreferrer" onClick={onClose} className="press flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#25d366] text-[15px] font-semibold text-white">
            <Send size={17} /> Send on WhatsApp
          </a>
          <div className="flex gap-2">
            <button onClick={() => onCopy(url)} className="press flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-line bg-surface text-[15px] font-semibold text-ink">
              {copied ? <Check size={17} strokeWidth={3} className="text-mint-deep" /> : <Link2 size={17} />} {copied ? "Copied" : "Copy link"}
            </button>
            {typeof navigator !== "undefined" && "share" in navigator && (
              <button
                onClick={() => navigator.share({ title: p.title, text, url }).then(onClose).catch(() => {})}
                className="press flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-line bg-surface text-[15px] font-semibold text-ink"
              >
                <Share2 size={17} /> More
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </>
  );
}

/** You're already going to something at this time: say what, and offer the way out. */
function ClashCard({ clash, leaving, onLeave }: { clash: NonNullable<Detail["clash"]>; leaving: boolean; onLeave: () => void }) {
  const s = new Date(clash.startAt);
  const e = new Date(+s + clash.durationMins * 6e4);
  const day = s.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  return (
    <div role="alert" className="mt-4 rounded-3xl border border-[#f2c48d] bg-[#fff6ea] p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fde3c2] text-[#9a4506]">
          <CalendarClock size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-ink">You have another plan then</p>
          <p className="mt-0.5 text-[13.5px] leading-snug text-ink-soft">
            You&apos;re going to <span className="font-semibold text-ink">{clash.title}</span>, {day}, {clock(s)} to {clock(e)}. Leave it to join this one.
          </p>
        </div>
      </div>
      <div className="mt-3.5 flex gap-2 pl-[52px]">
        <Link href={`/meet/plans/${clash.id}`} className="press flex h-9 items-center rounded-full bg-surface px-3.5 text-[13px] font-semibold text-ink" style={{ boxShadow: "var(--shadow-card)" }}>
          View that plan
        </Link>
        <button
          onClick={onLeave}
          disabled={leaving}
          className="press flex h-9 items-center gap-1.5 rounded-full bg-[#b45309] px-3.5 text-[13px] font-semibold text-white disabled:opacity-70"
        >
          {leaving && <Loader2 size={14} className="animate-spin" />}
          Leave that plan
        </button>
      </div>
    </div>
  );
}

/** The plan's group chat: open for people going (and the host), a locked preview for everyone else. */
/** "I'm here": during the plan, the people going tell the host they made it. */
function CheckinCard({ p, onDone }: { p: Detail; onDone: (mine: { at: string; confirmed: boolean }) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const c = p.checkin;
  if (c.window !== "open" || !(p.imIn || p.isHost)) return null;

  // the host sees arrivals; everyone else checks themselves in
  if (p.isHost && !p.imIn)
    return (
      <div className="mt-4 flex items-center gap-3 rounded-3xl bg-mint-soft p-4">
        <MapPinCheck size={20} className="shrink-0 text-mint-deep" />
        <p className="text-[14px] text-ink">
          <span className="tnum font-semibold">{c.here}</span> of <span className="tnum">{p.going}</span> have checked in
        </p>
      </div>
    );

  async function checkIn() {
    setBusy(true);
    setErr("");
    // your position is only compared with the venue, never saved
    const at = await new Promise<{ lat: number; lng: number } | null>((res) => {
      if (!("geolocation" in navigator)) return res(null);
      navigator.geolocation.getCurrentPosition(
        (g) => res({ lat: g.coords.latitude, lng: g.coords.longitude }),
        () => res(null),
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 },
      );
    });
    try {
      const r = await fetch(`/api/meet/plans/${p.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "checkin", ...(at ?? {}) }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Couldn't check you in. Try again.");
      haptic("success");
      onDone({ at: d.at, confirmed: d.confirmed });
    } catch (e) {
      haptic("warning");
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (c.mine)
    return (
      <div className="mt-4 flex items-center gap-3 rounded-3xl bg-mint-soft p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint text-white">
          <Check size={19} strokeWidth={3} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-ink">You&apos;re checked in</p>
          <p className="text-[13px] text-ink-soft">
            {new Date(c.mine.at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
            {c.here > 1 && ` · ${c.here} people here`}
          </p>
        </div>
      </div>
    );

  return (
    <div className="mt-4 rounded-3xl bg-hero p-4 text-white">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-display text-[18px] font-semibold leading-tight">Made it?</p>
          <p className="mt-0.5 text-[13px] text-white/70">{c.here > 0 ? `${c.here} already here. ` : ""}Let the host know you&apos;ve arrived.</p>
        </div>
        <button
          onClick={checkIn}
          disabled={busy}
          className="press flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-semibold text-hero disabled:opacity-70"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <MapPinCheck size={16} />}
          I&apos;m here
        </button>
      </div>
      {err && <p role="alert" className="mt-3 text-[13px] font-semibold text-[#ffd0c2]">{err}</p>}
    </div>
  );
}

function ChatEntry({ p }: { p: Detail }) {
  const member = p.imIn || p.isHost;
  if (p.chatMode === "off" && !p.isHost) return null;
  if (!member) {
    return (
      <div className="mt-4 flex items-center gap-3 rounded-3xl border border-dashed border-line-strong px-4 py-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-soft">
          <Lock size={17} />
        </span>
        <p className="min-w-0 flex-1 text-[13.5px] text-ink-soft">
          <span className="font-semibold text-ink">Group chat</span> opens once you&apos;re in. Sort out where to meet with the people going.
        </p>
      </div>
    );
  }
  const Icon = p.chatMode === "host" ? Megaphone : MessagesSquare;
  const sub =
    p.chatMode === "off"
      ? "Off for everyone. Tap to change"
      : p.chatMode === "host"
        ? p.isHost ? "Announcements: only you post" : "Updates from the host"
        : p.chatCount
          ? `${p.chatCount} ${p.chatCount === 1 ? "message" : "messages"} so far`
          : `Say hi to the ${Math.max(0, p.going - 1)} others going`;
  return (
    <Link
      href={`/plan-chat/${p.id}`}
      className="press mt-4 flex items-center gap-3 rounded-3xl bg-mint px-4 py-3.5 text-white"
      style={{ boxShadow: "var(--shadow-mint)" }}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/20">
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">Group chat</span>
        <span className="block truncate text-[12.5px] text-white/80">{sub}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-white/80" />
    </Link>
  );
}

function Countdown({ secs }: { secs: number }) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const unit = "ml-0.5 mr-2 text-[13px] font-semibold text-ink-faint";
  return (
    <div className="mt-3 flex items-baseline rounded-2xl bg-mint-soft px-4 py-3">
      <span className="mr-auto text-[13px] font-semibold text-mint-deep">Starts in</span>
      <span className="tnum font-display text-[26px] font-semibold leading-none text-ink">{h}</span>
      <span className={unit}>h</span>
      <span className="tnum font-display text-[26px] font-semibold leading-none text-ink">{String(m).padStart(2, "0")}</span>
      <span className={unit}>m</span>
      <span className="tnum font-display text-[26px] font-semibold leading-none text-ink">{String(s).padStart(2, "0")}</span>
      <span className="ml-0.5 text-[13px] font-semibold text-ink-faint">s</span>
    </div>
  );
}

/** Confirmation once you're in: a ticket with a date block and perforated notches. */
function Ticket({ p, start, end }: { p: Detail; start: Date; end: Date }) {
  return (
    <div className="relative mt-4 overflow-hidden rounded-3xl bg-hero text-white" style={{ boxShadow: "var(--shadow-pop)" }}>
      <div className="flex items-center gap-4 p-4">
        <div className="grid w-[62px] shrink-0 place-items-center rounded-2xl bg-white/10 py-2.5 text-center">
          <span className="text-[11px] font-semibold text-[#3ddc91]">{start.toLocaleDateString("en-IN", { month: "short" })}</span>
          <span className="tnum font-display text-[28px] font-semibold leading-none">{start.getDate()}</span>
          <span className="mt-0.5 text-[11px] text-white/60">{start.toLocaleDateString("en-IN", { weekday: "short" })}</span>
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-[#3ddc91]">Your spot is saved</p>
          <p className="mt-0.5 font-display text-[24px] font-semibold leading-tight">You&apos;re in</p>
          <p className="tnum mt-0.5 truncate text-[13px] text-white/65">
            {clock(start)} to {clock(end)} · {p.going} going
          </p>
        </div>
      </div>
      {/* perforation: two notches cut from the page colour, joined by a dashed tear line */}
      <div className="relative h-0">
        <span className="absolute -left-3 -top-3 size-6 rounded-full bg-bg" />
        <span className="absolute -right-3 -top-3 size-6 rounded-full bg-bg" />
        <span className="absolute inset-x-5 top-0 border-t border-dashed border-white/20" />
      </div>
      <div className="flex items-center gap-2 px-4 pb-4 pt-3.5 text-[13px] text-white/75">
        <MapPin size={14} className="shrink-0 text-[#3ddc91]" />
        <span className="truncate">
          {p.venue || p.neighborhood}
          {p.venue ? `, ${p.neighborhood}` : ""}
        </span>
      </div>
    </div>
  );
}

function Fact({
  Icon,
  label,
  sub,
  capitalize,
  action,
}: {
  Icon: typeof MapPin;
  label: string;
  sub?: string;
  capitalize?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-3.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-mint-soft text-mint-deep">
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[15px] font-semibold text-ink ${capitalize ? "capitalize" : ""}`}>{label}</p>
        {sub && <p className="truncate text-[12.5px] text-ink-faint">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
