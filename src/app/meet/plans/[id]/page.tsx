"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Repeat,
  Check,
  Gauge,
  CalendarX,
} from "lucide-react";
import { Skeleton } from "@/components/Skeleton";

type Detail = {
  id: string;
  title: string;
  category: string;
  neighborhood: string;
  venue: string;
  when: string;
  durationMins: number;
  skillLevel: string;
  womenOnly: boolean;
  recurring: boolean;
  capacity: number;
  going: number;
  spotsLeft: number;
  imIn: boolean;
  attendees: { id: string; name: string; photo: string }[];
};

const EASE = [0.16, 1, 0.3, 1] as const;
const MAX_FACES = 5;

export default function PlanDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [p, setP] = useState<Detail | null | "missing">(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      fetch(`/api/meet/plans/${id}`)
        .then((r) => r.json())
        .then((d) => setP(d.error ? "missing" : d))
        .catch(() => setP("missing")),
    [id],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function toggle() {
    if (!p || p === "missing") return;
    setBusy(true);
    const next = !p.imIn;
    setP({
      ...p,
      imIn: next,
      going: p.going + (next ? 1 : -1),
      spotsLeft: Math.max(0, p.spotsLeft + (next ? -1 : 1)),
    });
    try {
      await fetch(`/api/meet/plans/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: next ? "in" : "out" }),
      });
      await load(); // pulls the real attendee list so your face slides into (or out of) the stack
    } finally {
      setBusy(false);
    }
  }

  const back = (
    <button
      onClick={() => router.back()}
      aria-label="Back"
      className="press mb-3 grid size-9 place-items-center rounded-full bg-surface text-ink-soft"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <ArrowLeft size={18} />
    </button>
  );

  if (p === null) {
    return (
      <div role="status" aria-label="Loading plan" className="px-4 pt-3">
        {back}
        <div className="flex gap-1.5">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="mt-3 h-8 w-3/4" />
        <div className="mt-5 space-y-3 rounded-3xl border border-line bg-surface p-4">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-1/3" />
        </div>
        <Skeleton className="mt-4 h-28 w-full rounded-3xl" />
        <Skeleton className="mt-4 h-[52px] w-full rounded-2xl" />
      </div>
    );
  }

  if (p === "missing") {
    return (
      <div className="px-4 pt-3">
        {back}
        <div className="pop-in mt-6 flex flex-col items-center rounded-3xl border border-line bg-surface px-6 py-10 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-surface-2 text-ink-soft">
            <CalendarX size={26} />
          </span>
          <h2 className="mt-4 font-display text-xl font-semibold text-ink">
            This plan is gone
          </h2>
          <p className="mt-1.5 max-w-[26ch] text-sm text-ink-soft">
            It may have been cancelled or already wrapped up.
          </p>
          <button
            onClick={() => router.push("/meet/plans")}
            className="press mt-5 rounded-full bg-mint px-5 py-2.5 text-[14px] font-semibold text-white"
          >
            See other plans
          </button>
        </div>
      </div>
    );
  }

  const fill = p.capacity ? Math.min(1, p.going / p.capacity) : 0;
  const faces = p.attendees.slice(0, MAX_FACES);
  const extra = p.going - faces.length;
  const full = !p.imIn && p.spotsLeft === 0;

  return (
    <div className="px-4 pt-3 pb-6">
      {back}

      <div className="stagger">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-mint-soft px-2.5 py-0.5 text-[11px] font-semibold text-mint-deep">
              {p.category}
            </span>
            {p.recurring && (
              <span className="flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                <Repeat size={10} /> Weekly
              </span>
            )}
            {p.womenOnly && (
              <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[10px] font-semibold text-rose">
                Women only
              </span>
            )}
          </div>
          <h1 className="mt-2.5 font-display text-[1.8rem] font-semibold leading-tight tracking-tight text-ink text-balance">
            {p.title}
          </h1>
        </div>

        <div
          className="mt-4 divide-y divide-line rounded-3xl border border-line bg-surface px-4"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <InfoRow Icon={Clock} label={p.when} sub={`${p.durationMins} min`} />
          <InfoRow
            Icon={MapPin}
            label={p.venue || p.neighborhood}
            sub={p.venue ? p.neighborhood : undefined}
          />
          <InfoRow
            Icon={Gauge}
            label={p.skillLevel.replace("-", " ")}
            capitalize
          />
        </div>

        <div
          className="mt-4 rounded-3xl border border-line bg-surface p-4"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-1.5">
                <Ticker
                  value={p.spotsLeft}
                  reduce={!!reduce}
                  className="font-display text-[1.75rem] font-semibold leading-none text-mint-deep"
                />
                <span className="text-[13px] text-ink-faint">
                  of {p.capacity}
                </span>
              </div>
              <p className="mt-1 text-[13px] font-semibold text-ink-faint">
                {p.spotsLeft === 1 ? "spot left" : "spots left"}
              </p>
            </div>

            <div className="flex items-center -space-x-2.5">
              <AnimatePresence initial={false} mode="popLayout">
                {faces.map((a) => (
                  <motion.img
                    key={a.id}
                    layout={!reduce}
                    initial={{ opacity: 0, scale: 0.85, x: reduce ? 0 : -8 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
                    src={a.photo}
                    alt={a.name}
                    title={a.name}
                    className="size-9 rounded-full border-2 border-surface object-cover"
                  />
                ))}
                {extra > 0 && (
                  <motion.span
                    key="extra"
                    layout={!reduce}
                    className="tnum grid size-9 place-items-center rounded-full border-2 border-surface bg-surface-2 text-[11px] font-semibold text-ink-soft"
                  >
                    +{extra}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <motion.div
              className="h-full origin-left rounded-full bg-mint"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: fill }}
              transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
            />
          </div>
          <p className="mt-2 text-[12px] text-ink-soft">
            <Ticker
              value={p.going}
              reduce={!!reduce}
              className="font-semibold text-ink"
            />{" "}
            going
          </p>
        </div>

        <div>
          <motion.button
            onClick={toggle}
            disabled={busy || full}
            aria-pressed={p.imIn}
            whileTap={reduce ? undefined : { scale: 0.97 }}
            className={`relative mt-5 flex h-[52px] w-full items-center justify-center overflow-hidden rounded-2xl border font-semibold transition-[background-color,border-color,color,box-shadow] duration-300 disabled:cursor-default ${
              p.imIn
                ? "border-mint bg-mint-soft text-mint-deep"
                : full
                  ? "border-line bg-surface-2 text-ink-faint"
                  : "border-mint bg-mint text-white"
            }`}
            style={{
              boxShadow: p.imIn || full ? "none" : "var(--shadow-mint)",
            }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={p.imIn ? "in" : full ? "full" : "out"}
                initial={{
                  opacity: 0,
                  y: reduce ? 0 : 14,
                  filter: "blur(4px)",
                }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{
                  opacity: 0,
                  y: reduce ? 0 : -14,
                  filter: "blur(4px)",
                  transition: { duration: 0.15 },
                }}
                transition={{ duration: 0.28, ease: EASE }}
                className="flex items-center gap-1.5"
              >
                {p.imIn ? (
                  <>
                    <motion.span
                      initial={{
                        scale: reduce ? 1 : 0.5,
                        rotate: reduce ? 0 : -30,
                      }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{
                        type: "spring",
                        duration: 0.45,
                        bounce: 0.5,
                        delay: 0.05,
                      }}
                      className="grid size-5 place-items-center rounded-full bg-mint text-white"
                    >
                      <Check size={13} strokeWidth={3} />
                    </motion.span>
                    You are in
                  </>
                ) : full ? (
                  "Plan is full"
                ) : (
                  "Save my spot"
                )}
              </motion.span>
            </AnimatePresence>
          </motion.button>
          <AnimatePresence initial={false}>
            {p.imIn && (
              <motion.p
                key="hint"
                initial={{ opacity: 0, y: reduce ? 0 : -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.25, ease: EASE }}
                className="mt-2 text-center text-[12px] text-ink-faint"
              >
                Plans change. Tap again to give your spot back.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  Icon,
  label,
  sub,
  capitalize,
}: {
  Icon: typeof Clock;
  label: string;
  sub?: string;
  capitalize?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-mint-soft text-mint-deep">
        <Icon size={17} />
      </span>
      <div className="min-w-0">
        <p
          className={`truncate text-[14.5px] font-semibold text-ink ${capitalize ? "capitalize" : ""}`}
        >
          {label}
        </p>
        {sub && <p className="truncate text-[12px] text-ink-faint">{sub}</p>}
      </div>
    </div>
  );
}

// A number that rolls to its new value: old digit slides out, new one slides in.
function Ticker({
  value,
  reduce,
  className = "",
}: {
  value: number;
  reduce: boolean;
  className?: string;
}) {
  return (
    <span className={`tnum relative -my-[0.15em] inline-flex overflow-hidden py-[0.15em] ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: reduce ? 0 : "60%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: reduce ? 0 : "-60%", opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
