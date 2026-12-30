"use client";

import { useProfile } from "../profile";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Loader2, Minus, Plus } from "lucide-react";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { VenueInput } from "@/components/VenueInput";
import { WhenChip } from "@/components/ui";
import { coverFor } from "@/lib/covers";
import { haptic } from "@/lib/haptics";
import { AudiencePicker } from "@/components/AudiencePicker";
import { ANYONE, type Audience } from "@/lib/audienceText";

const SKILLS = ["all-levels", "beginner", "intermediate", "advanced"];
const cats = (DEFAULT_CATEGORIES as { id: string; label: string }[]) ?? [];
const EASE = [0.16, 1, 0.3, 1] as const;

/** "2026-12-13T19:30" in local time, the format datetime-local reads and writes. */
function toLocalInput(d: Date) {
  const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`;
}

export default function CreatePlanPage() {
  return (
    <Suspense fallback={null}>
      <CreatePlan />
    </Suspense>
  );
}

function CreatePlan() {
  const router = useRouter();
  const reduce = useReducedMotion();
  // "Post it" on a group opens this prefilled: ?category=&startAt=<iso>&groupId=&title=
  const q = useSearchParams();
  const preAt = q.get("startAt") ? new Date(q.get("startAt")!) : null;
  const groupId = q.get("groupId") ?? "";
  const four = q.get("four") ?? ""; // from today's question: the people in your four get an invite
  const [guests, setGuests] = useState<string[]>([]);
  useEffect(() => {
    if (!four) return;
    fetch("/api/meet/adda").then((r) => r.json()).then((d) => d.question?.id === four && !d.result?.asked && setGuests((d.result?.four ?? []).flatMap((p: { name?: string }) => p.name ?? []))).catch(() => {});
  }, [four]);
  const [title, setTitle] = useState(() => q.get("title")?.slice(0, 120) ?? "");
  const [category, setCategory] = useState(() => {
    const c = q.get("category");
    return cats.some((x) => x.id === c) ? c! : (cats[0]?.id ?? "cafe");
  });
  const [startAt, setStartAt] = useState(() => (preAt && !Number.isNaN(+preAt) ? toLocalInput(preAt) : ""));
  const [minAt] = useState(() => toLocalInput(new Date()));
  const [venueName, setVenue] = useState("");
  const [area, setArea] = useState(""); // the picked venue's neighbourhood
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [capacity, setCapacity] = useState(8);
  const [skillLevel, setSkill] = useState("all-levels");
  const [womenOnly, setWomen] = useState(false);
  const [picked, setAudience] = useState<Audience | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  const d = useProfile().profile;
  const myArea = d ? (d.neighborhood && d.neighborhood !== "Nearby" ? d.neighborhood : (d.city ?? "")) : "";
  // a private account's plan reaches friends and followers, or the whole group when it's a group's
  const isPrivate = d?.privacy === "private" && !groupId;
  const audience = picked ?? (isPrivate ? { ...ANYONE, who: "followers" as const } : ANYONE);

  const past = Boolean(startAt) && startAt < minAt; // same format, so string order is time order
  const valid = title.trim() && startAt && !past;
  const clampCap = (n: number) => Math.max(2, Math.min(50, n || 2));

  async function create() {
    if (!valid) return;
    if (+new Date(startAt) < Date.now()) {
      haptic("warning");
      setErr("That time has passed. Pick a later one.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/meet/plans", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          startAt: new Date(startAt).toISOString(),
          venueName,
          neighborhood: area,
          groupId: groupId || undefined,
          four: guests.length > 0 || undefined,
          capacity,
          skillLevel,
          womenOnly,
          audience,
          lat: coords?.lat,
          lng: coords?.lng,
        }),
      });
      const d = await r.json();
      if (d.id) {
        // a short beat of celebration before we hand off to the plan page
        haptic("success");
        setDone(true);
        setTimeout(
          () => router.push(`/meet/plans/${d.id}`),
          reduce ? 300 : 1100,
        );
        return;
      }
      haptic("warning");
      setErr(d.error ?? "Could not create the plan. Try again.");
    } catch {
      haptic("warning");
      setErr("Could not reach the server. Try again.");
    }
    setBusy(false);
  }

  const field =
    "w-full rounded-2xl border border-line-strong bg-bg-2 px-4 py-3 text-[16px] text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-ink-faint focus:border-mint focus:ring-4 focus:ring-mint/15";

  return (
    <div className="px-4 pt-3 pb-8">
      <button
        onClick={() => router.back()}
        aria-label="Back"
        className="press mb-3 grid size-10 place-items-center rounded-full bg-surface text-ink-soft"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <ArrowLeft size={18} />
      </button>
      <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight text-ink">
        Start a plan
      </h1>
      <p className="mt-2 text-[14px] text-ink-soft">
        Pick a time and place. Anyone nearby can join.
      </p>

      {/* live preview: this is how the plan will look in everyone's Plans list */}
      <div className="relative mt-5 aspect-[16/10] overflow-hidden rounded-[28px] bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
        <AnimatePresence initial={false}>
          <motion.img
            key={category}
            src={coverFor(category, category)}
            alt=""
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="absolute inset-0 size-full object-cover"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {startAt ? (
            <WhenChip start={new Date(startAt)} durationMins={60} className="shadow-sm" />
          ) : (
            <span className="rounded-full bg-black/25 px-2.5 py-1 text-[12px] font-semibold text-white/80 backdrop-blur-md">Pick a time</span>
          )}
          <span className="rounded-full bg-black/25 px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-md">
            {womenOnly ? "Women only" : (cats.find((c) => c.id === category)?.label ?? "")}
          </span>
        </div>
        <div className="absolute inset-x-4 bottom-3.5">
          <p className={`font-display text-[22px] font-semibold leading-tight text-balance ${title.trim() ? "text-white" : "text-white/60"}`}>
            {title.trim() || "Your plan"}
          </p>
          <p className="mt-0.5 truncate text-[13px] text-white/75">
            {venueName.trim() || "Somewhere nearby"} · {capacity} spots
          </p>
        </div>
      </div>

      <div className="stagger mt-6 space-y-5">
        <Field label="What is the plan" htmlFor="plan-title">
          <input
            id="plan-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Sunday box cricket"
            className={field}
            maxLength={120}
          />
        </Field>

        <Field label="Category">
          <div
            role="radiogroup"
            aria-label="Category"
            className="no-bar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
          >
            {cats.map((c) => {
              const on = c.id === category;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    haptic("tick");
                    setCategory(c.id);
                  }}
                  className={`press relative flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-[13px] font-semibold transition-colors duration-200 ${
                    on
                      ? "border-mint text-white"
                      : "border-line-strong bg-bg-2 text-ink-soft"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="create-cat-pill"
                      className="absolute inset-0 rounded-full bg-mint"
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: "spring", duration: 0.35, bounce: 0.15 }
                      }
                    />
                  )}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img loading="lazy" decoding="async" src={coverFor(c.id, c.id, 96)} alt="" className="relative size-7 rounded-full object-cover" />
                  <span className="relative">{c.label}</span>
                </button>
              );
            })}
          </div>
        </Field>

        <Field label="When" htmlFor="plan-when">
          <input
            id="plan-when"
            type="datetime-local"
            value={startAt}
            min={minAt}
            onChange={(e) => setStartAt(e.target.value)}
            aria-invalid={past}
            className={field}
          />
        </Field>

        <Field label="Where" htmlFor="plan-where" className="relative z-20">
          <VenueInput
            id="plan-where"
            large
            value={venueName}
            onChange={(v) => {
              setVenue(v);
              setCoords(null);
              setArea("");
            }}
            onPick={(p) => {
              setVenue(p.name);
              setCoords({ lat: p.lat, lng: p.lng });
              setArea(p.address.split(",")[0]?.trim() ?? "");
            }}
            placeholder={myArea ? `A cafe, park or court in ${myArea}` : "A cafe, park or court nearby"}
          />
        </Field>

        <div className="flex gap-3">
          <Field label="Spots" htmlFor="plan-spots" className="flex-1">
            <div className="flex items-center rounded-2xl border border-line-strong bg-bg-2 p-1 transition-[border-color,box-shadow] duration-200 focus-within:border-mint focus-within:ring-4 focus-within:ring-mint/15">
              <button
                type="button"
                aria-label="Fewer spots"
                onClick={() => {
                  haptic("tick");
                  setCapacity((c) => clampCap(c - 1));
                }}
                className="press grid size-10 place-items-center rounded-xl text-ink-soft"
              >
                <Minus size={16} />
              </button>
              <input
                id="plan-spots"
                type="number"
                inputMode="numeric"
                min={2}
                max={50}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                onBlur={() => setCapacity(clampCap(capacity))}
                className="tnum w-full min-w-0 bg-transparent text-center text-[16px] font-semibold text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                type="button"
                aria-label="More spots"
                onClick={() => {
                  haptic("tick");
                  setCapacity((c) => clampCap(c + 1));
                }}
                className="press grid size-10 place-items-center rounded-xl text-ink-soft"
              >
                <Plus size={16} />
              </button>
            </div>
          </Field>
          <Field label="Skill" htmlFor="plan-skill" className="flex-1">
            <select
              id="plan-skill"
              value={skillLevel}
              onChange={(e) => setSkill(e.target.value)}
              className={`${field} capitalize`}
            >
              {SKILLS.map((s) => (
                <option key={s} value={s}>
                  {s.replace("-", " ")}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div>
          <button
            type="button"
            role="switch"
            aria-checked={womenOnly}
            onClick={() => setWomen((v) => !v)}
            className={`press flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-[15px] font-semibold transition-colors duration-200 ${
              womenOnly
                ? "border-rose bg-rose-soft text-rose"
                : "border-line-strong bg-bg-2 text-ink-soft"
            }`}
          >
            Women only
            <span
              className={`flex h-6 w-10 items-center rounded-full p-0.5 transition-colors duration-200 ${womenOnly ? "bg-rose" : "bg-surface-2"}`}
            >
              <span
                className="size-5 rounded-full bg-white shadow-sm transition-transform duration-300"
                style={{
                  transform: womenOnly ? "translateX(16px)" : "none",
                  transitionTimingFunction: "var(--ease-spring)",
                }}
              />
            </span>
          </button>
        </div>
        <AudiencePicker value={audience} onChange={setAudience} isPrivate={isPrivate} />
      </div>

      <AnimatePresence>
        {err && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="mt-4 text-center text-[13px] font-semibold text-rose"
          >
            {err}
          </motion.p>
        )}
      </AnimatePresence>

      {guests.length > 0 && (
        <p role="status" className="mt-5 rounded-2xl bg-mint-soft px-4 py-3 text-[14px] font-semibold leading-snug text-mint-deep">
          {audience.who === "everyone" && !audience.kinds.length && !audience.fields.length ? `${guests.join(", ")} will get an invite. They can say no.` : `Only an open plan can invite ${guests.join(", ")}. Choose Everyone above to ask them.`}
        </p>
      )}
      <button
        onClick={create}
        disabled={!valid || busy}
        className="press mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-mint font-semibold text-white transition-[opacity,box-shadow] duration-200 disabled:opacity-40"
        style={{ boxShadow: valid ? "var(--shadow-mint)" : "none" }}
      >
        {busy && <Loader2 size={17} className="animate-spin" />}{" "}
        {busy ? "Posting" : "Create plan"}
      </button>
      {!valid && (
        <p className={`mt-2 text-center text-[12px] ${past ? "font-semibold text-rose" : "text-ink-faint"}`}>
          {past ? "That time has passed. Pick a later one." : "Add a name and a time to post it."}
        </p>
      )}

      <AnimatePresence>
        {done && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center bg-bg/85 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex flex-col items-center text-center">
              <div className="relative grid size-20 place-items-center">
                <span
                  aria-hidden
                  className="pulse-ring absolute inset-0 rounded-full bg-mint/30"
                />
                <motion.span
                  initial={{ scale: reduce ? 1 : 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", duration: 0.5, bounce: 0.45 }}
                  className="relative grid size-20 place-items-center rounded-full bg-mint text-white"
                  style={{ boxShadow: "var(--shadow-mint)" }}
                >
                  <svg
                    width="36"
                    height="36"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <motion.path
                      d="M5 12.5l4.5 4.5L19 7.5"
                      initial={{ pathLength: reduce ? 1 : 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.35, delay: 0.15, ease: EASE }}
                    />
                  </svg>
                </motion.span>
              </div>
              <motion.p
                initial={{ opacity: 0, y: reduce ? 0 : 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.2, ease: EASE }}
                className="mt-5 font-display text-2xl font-semibold text-ink"
              >
                Your plan is live
              </motion.p>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3, delay: 0.3 }}
                className="mt-1 text-sm text-ink-soft"
              >
                People nearby can jump in now.
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {done && (
        <span className="sr-only" role="status">
          Plan created
        </span>
      )}
    </div>
  );
}

function Field({
  label,
  htmlFor,
  className = "",
  children,
}: {
  label: string;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`group ${className}`}>
      {htmlFor ? (
        <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-semibold text-ink-faint transition-colors duration-200 group-focus-within:text-mint-deep">
          {label}
        </label>
      ) : (
        <p className="mb-1.5 block text-[13px] font-semibold text-ink-faint transition-colors duration-200 group-focus-within:text-mint-deep">{label}</p>
      )}
      {children}
    </div>
  );
}
