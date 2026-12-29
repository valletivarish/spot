"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Loader2, MapPin, Minus, Plus, X, Zap } from "lucide-react";
import categories from "@/config/categories.json";
import { coverFor } from "@/lib/covers";
import { haptic } from "@/lib/haptics";
import { useDialog } from "./useDialog";
import { clampPlayers, quickPlansFor, quickTimes, type QuickPlan, type QuickTime } from "@/lib/quickPlans";

const labelOf = new Map((categories as { id: string; label: string }[]).map((c) => [c.id, c.label]));

/** "Up for it now?": start a game, a jam or a chai with people nearby in two taps. Things you're into come first. */
export function QuickMeetup() {
  const [into, setInto] = useState<Set<string>>(new Set());
  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  const [open, setOpen] = useState<QuickPlan | null>(null);
  // drawn once your interests are in, so the chips don't reorder under your thumb
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetch("/api/meet/me")
      .then((r) => r.json())
      .then((d) => {
        setInto(new Set<string>(d.interests ?? []));
        setArea(d.neighborhood || "");
        setCity(d.city || "");
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  // your city's own ideas lead, then things you're into
  const score = (q: QuickPlan) => (q.city ? 2 : 0) + Number(into.has(labelOf.get(q.category) ?? ""));
  const list = quickPlansFor(city).sort((a, b) => score(b) - score(a));

  if (!ready) return <div className="mt-5 h-[88px]" aria-hidden />;

  return (
    <section aria-label="Up for it now" className="mt-5">
      <div className="flex items-end justify-between px-5">
        <h2 className="flex items-center gap-1.5 font-display text-[19px] font-semibold text-ink">
          <Zap size={16} className="text-mint-deep" /> Up for it now?
        </h2>
        <p className="text-[12px] text-ink-faint">Start one, people nearby join</p>
      </div>
      <div className="no-bar mt-2.5 flex gap-2 overflow-x-auto px-4 pb-1">
        {list.map((q) => (
          <button
            key={q.id}
            onClick={() => {
              haptic("tap", "open");
              setOpen(q);
            }}
            className="press flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface py-1.5 pl-1.5 pr-3.5"
          >
            <img loading="lazy" decoding="async" src={coverFor(q.category, q.id, 120)} alt="" className="size-8 rounded-full object-cover" />
            <span className="text-[13.5px] font-semibold text-ink">{q.label}</span>
            {q.city && <MapPin size={12} className="-ml-1 text-mint-deep" aria-label={`Only in ${q.city}`} />}
          </button>
        ))}
      </div>
      <AnimatePresence>{open && <QuickSheet plan={open} area={area} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}

function QuickSheet({ plan, area, onClose }: { plan: QuickPlan; area: string; onClose: () => void }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [times] = useState<QuickTime[]>(() => quickTimes());
  const [when, setWhen] = useState<QuickTime>(times[0]);
  const [title, setTitle] = useState(plan.title);
  const [players, setPlayers] = useState(plan.players);
  const [where, setWhere] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const box = useDialog(onClose);

  async function post() {
    setBusy(true);
    setErr("");
    const r = await fetch("/api/meet/plans", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: title.trim() || plan.title,
        category: plan.category,
        startAt: when.at.toISOString(),
        durationMins: plan.mins,
        capacity: players,
        venueName: where.trim(),
        neighborhood: area,
        description: "Started with Up for it now. Turn up, say hi, play.",
      }),
    }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok || !d?.id) {
      haptic("warning");
      return setErr(d?.error ?? "Couldn't post that. Try again");
    }
    haptic("success");
    router.push(`/meet/plans/${d.id}`);
  }

  return (
    <>
      <motion.div
        className="fixed inset-0 z-40 bg-black/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden
      />
      <motion.div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={`Start ${plan.label}`}
        className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[440px] rounded-t-[28px] bg-bg px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3"
        initial={{ y: reduce ? 0 : "100%", opacity: reduce ? 0 : 1 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: reduce ? 0 : "100%", opacity: reduce ? 0 : 1 }}
        transition={{ type: "spring", damping: 32, stiffness: 340 }}
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-line-strong" aria-hidden />
        <div className="mt-3 flex items-center gap-3">
          <img loading="lazy" decoding="async" src={coverFor(plan.category, plan.id, 200)} alt="" className="size-12 rounded-2xl object-cover" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-mint-deep">{plan.city ? `Only in ${plan.city}` : "Up for it now"}</p>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 120))}
              aria-label="Plan name"
              className="w-full bg-transparent font-display text-[20px] font-semibold leading-tight text-ink outline-none"
            />
          </div>
          <button onClick={onClose} aria-label="Close" className="press grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-soft">
            <X size={17} />
          </button>
        </div>

        <p className="mb-2 mt-5 text-[13px] font-semibold text-ink-soft">When</p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="When">
          {times.map((t) => (
            <button
              key={t.id}
              role="radio"
              aria-checked={when.id === t.id}
              onClick={() => {
                haptic("tick");
                setWhen(t);
              }}
              className={`press rounded-full border px-3.5 py-2 text-[13.5px] font-semibold ${when.id === t.id ? "border-mint bg-mint text-white" : "border-line-strong bg-surface text-ink-soft"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between">
          <p className="text-[13px] font-semibold text-ink-soft">People, including you</p>
          <div className="flex items-center gap-3">
            <button onClick={() => setPlayers(clampPlayers(players - 1))} aria-label="Fewer" className="press grid size-9 place-items-center rounded-full border border-line-strong text-ink">
              <Minus size={16} />
            </button>
            <span className="tnum w-6 text-center text-[17px] font-semibold text-ink" aria-live="polite">{players}</span>
            <button onClick={() => setPlayers(clampPlayers(players + 1))} aria-label="More" className="press grid size-9 place-items-center rounded-full border border-line-strong text-ink">
              <Plus size={16} />
            </button>
          </div>
        </div>

        <label htmlFor="quick-where" className="mb-2 mt-5 block text-[13px] font-semibold text-ink-soft">
          Where <span className="font-normal text-ink-faint">· optional, you can add it after</span>
        </label>
        <div className="flex h-12 items-center gap-2 rounded-2xl border border-line-strong bg-surface px-3.5">
          <MapPin size={16} className="shrink-0 text-ink-faint" />
          <input
            id="quick-where"
            value={where}
            onChange={(e) => setWhere(e.target.value.slice(0, 120))}
            placeholder={area ? `A spot near ${area}` : "A park, a cafe, a turf"}
            className="min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-faint"
          />
        </div>

        {err && <p role="alert" className="mt-3 text-center text-[13px] font-semibold text-rose">{err}</p>}
        <button
          onClick={post}
          disabled={busy}
          className="press mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-full bg-mint py-3.5 text-[16px] font-semibold text-white disabled:opacity-50"
        >
          {busy && <Loader2 size={18} className="animate-spin" />}
          Post it
        </button>
        <p className="mt-2 text-center text-[12px] text-ink-faint">It goes up as a public plan near you. Share it on WhatsApp next.</p>
      </motion.div>
    </>
  );
}
