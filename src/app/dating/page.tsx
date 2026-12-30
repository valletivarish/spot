"use client";

import { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  motion,
  useMotionValue,
  useTransform,
  animate,
  AnimatePresence,
  useDragControls,
  useReducedMotion,
  useMotionValueEvent,
  type PanInfo,
} from "framer-motion";
import { ArrowRight, Heart, X, BadgeCheck, MapPin, RotateCcw, RefreshCw, Sparkles, ChevronUp, SlidersHorizontal, MessageCircle } from "lucide-react";
import type { FeedAd } from "@/components/SponsoredCard";
import { AdMenu, openAd } from "@/components/AdMeta";
import { Skeleton } from "@/components/Skeleton";
import { LikeBurst } from "@/components/LikeBurst";
import { Reaction, type ReactionKind } from "@/components/Reaction";
import { DatingFilters, type Filters } from "@/components/DatingFilters";
import { useDialog } from "@/components/useDialog";
import { haptic } from "@/lib/haptics";
import { sfx } from "@/lib/sound";
import { YOUR_TURN_LIMIT } from "@/lib/dating";
import { relativeTime } from "@/lib/utils";
import type { DatingPrompt } from "@/lib/types";
import type { Evening } from "@/lib/evenings";
import { EveningTicket, placeOf } from "@/components/Evening";
import { fmtWhen } from "@/components/DateInvite";
import { MatchOverlay, type MatchInfo } from "./MatchOverlay";
import { HABITS, HABIT_KEYS, feetInches, intentOf, professionLabel, type DatingDetails } from "@/lib/datingProfile";
import { Briefcase, Cigarette, Dumbbell, Languages, Ruler, Utensils, Wine } from "lucide-react";

type Card = {
  id: string;
  name: string;
  age: number;
  neighborhood: string;
  distanceKm: number | null;
  interests: string[];
  bio: string;
  photo: string;
  photos?: string[];
  verified: boolean;
  isNew?: boolean;
  prompts?: DatingPrompt[];
  details?: DatingDetails;
  films?: string[];
  // what you two share: plans you were both at, mutual friends, then profile overlap
  common?: string[];
  // their own post photos first, then covers for what they're into
  gallery?: { src: string; label: string }[];
  // their newest post: what they're up to right now
  vibe?: { text: string; at: string; place: string } | null;
  // three evenings that suit you both; the first is the one they picked when `asked`
  evenings?: Evening[];
  asked?: boolean;
  ad?: FeedAd;
};

function Tile({ src, label, className = "" }: { src: string; label: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-[22px] bg-surface ${className}`}>
      <img src={src} alt={label} className="absolute inset-0 h-full w-full object-cover" />
      {label && (
        <>
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
          <span className="absolute inset-x-3 bottom-2.5 line-clamp-2 text-[13px] font-semibold leading-tight text-white">{label}</span>
        </>
      )}
    </div>
  );
}

type Exit = "like" | "pass";

// iOS-style drawer curve: quick to respond, long gentle settle.
const DRAWER = [0.32, 0.72, 0, 1] as const;
const BTN_SPRING = { type: "spring", stiffness: 600, damping: 22 } as const;

// Rose-filled badge with a crisp white check (fill="currentColor" turned the check into a blob).
function Verified({ size = 20 }: { size?: number }) {
  return <BadgeCheck size={size} className="mb-1 shrink-0 text-white" fill="var(--rose)" aria-label="Verified" />;
}


/** Not them in the photo? One tap sends it to our team; the person isn't told who reported. */
function ReportPhoto({ id, name }: { id: string; name: string }) {
  const [state, setState] = useState<"" | "ask" | "sent" | "failed">("");
  async function send() {
    const r = await fetch("/api/safety/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetId: id, reason: "fake profile" }) }).catch(() => null);
    setState(r?.ok ? "sent" : "failed");
  }
  if (state === "sent") return <p role="status" className="py-3 text-center text-[13px] text-ink-soft">Thanks. We&apos;ll look at {name.split(" ")[0]}&apos;s profile.</p>;
  return (
    <button onClick={() => (state === "ask" || state === "failed" ? send() : setState("ask"))} className="press w-full py-3 text-center text-[13px] font-semibold text-ink-faint">
      {state === "ask" ? "Tap again to report this as a fake profile" : state === "failed" ? "Couldn't send. Tap to try again" : "These photos aren't real? Report"}
    </button>
  );
}

// A full Hinge-style profile: real portrait, their own prompt answers, then cards derived from real data (no stock filler).
function ProfileSheet({ card, pick, onPick, onClose, onPass, onLike, likePaused }: { card: Card; pick: number; onPick: (k: number) => void; onClose: () => void; onPass: () => void; onLike: () => void; likePaused?: boolean }) {
  const controls = useDragControls();
  const reduce = useReducedMotion();

  const box = useDialog(onClose);

  return (
    <motion.div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label={`${card.name}'s profile`}
      initial={reduce ? { opacity: 0 } : { y: "100%" }}
      animate={reduce ? { opacity: 1 } : { y: 0 }}
      exit={reduce ? { opacity: 0, transition: { duration: 0.15 } } : { y: "100%", transition: { duration: 0.32, ease: DRAWER } }}
      transition={{ duration: 0.5, ease: DRAWER }}
      // drag-to-dismiss, started only from the header so the body still scrolls
      drag={reduce ? false : "y"}
      dragControls={controls}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0.04, bottom: 1 }}
      onDragEnd={(_e, info) => {
        if (info.offset.y > 140 || (info.velocity.y > 500 && info.offset.y > 20)) onClose();
      }}
      className="fixed inset-0 z-50 mx-auto max-w-[440px] overflow-y-auto bg-bg"
    >
      <header
        onPointerDown={(e) => controls.start(e)}
        className="sticky top-0 z-10 touch-none bg-bg/85 px-4 pb-3 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-xl"
      >
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-line-strong" aria-hidden />
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="press grid size-9 place-items-center rounded-full bg-surface text-ink-soft" aria-label="Close profile">
            <ChevronUp size={20} className="rotate-180" />
          </button>
          <p className="font-display text-lg font-semibold text-ink">{card.name}</p>
        </div>
      </header>

      <div className="stagger space-y-3 px-4 pb-36 pt-1">
        <div className="relative overflow-hidden rounded-[32px]" style={{ boxShadow: "var(--shadow-card)" }}>
          <img src={card.photo} alt={card.name} className="aspect-[4/5] w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0707] via-[#0b0707]/40 via-30% to-transparent to-55%" />
          {card.isNew && (
            <span className="absolute left-4 top-4 rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-semibold text-white backdrop-blur-md">New here</span>
          )}
          <div className="absolute inset-x-0 bottom-0 p-5">
            <h2 className="font-display text-[40px] font-normal leading-[0.95] text-white">
              {card.name} <span className="tnum whitespace-nowrap text-[30px] text-white/80">{card.age}{card.verified && <span className="ml-2 inline-block align-middle"><Verified size={22} /></span>}</span>
            </h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Glass><MapPin size={12} /> {card.neighborhood}</Glass>
              {card.distanceKm != null && <Glass><span className="tnum">{card.distanceKm < 2 ? "Under 2 km" : `${card.distanceKm} km`}</span></Glass>}
            </div>
          </div>
        </div>

        {!!card.common?.length && (
          <div className="rounded-[24px] border border-rose/25 bg-gradient-to-br from-rose/15 to-transparent p-5">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-rose">
              <Sparkles size={14} /> Why you two
            </p>
            <ul className="mt-2 space-y-1.5">
              {card.common.map((c) => (
                <li key={c} className="text-[16px] leading-snug text-ink">{c}</li>
              ))}
            </ul>
          </div>
        )}

        {!!card.evenings?.length && (
          <fieldset className="rounded-[24px] bg-[#fdeee2] p-5 text-[#2a1512]">
            <legend className="sr-only">Pick an evening</legend>
            <p aria-hidden className="font-display text-[22px] font-semibold leading-tight">Pick an evening</p>
            <div className="mt-2 divide-y divide-[#2a1512]/15">
              {card.evenings.map((e, k) => (
                <label key={e.id} className="flex cursor-pointer gap-3 py-3">
                  <input type="radio" name="evening" checked={pick === k} onChange={() => { haptic("tick"); onPick(k); }} className="mt-1 size-5 shrink-0 accent-[#c81e48] [color-scheme:light]" />
                  <span className="min-w-0">
                    <span className="block text-[16px] font-semibold leading-snug">{e.title}</span>
                    <span className="mt-0.5 block text-[14px] leading-snug text-[#2a1512]/80">{e.line}</span>
                    <span className="mt-1 block text-[13px] font-semibold text-[#9c1f42]">{[k === 0 && card.asked ? `${card.name.split(" ")[0]}'s pick` : "", e.at ? fmtWhen(e.at) : "", placeOf(e)].filter(Boolean).join(" · ")}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <Basics d={card.details} />

        {card.photos?.map((src, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} src={src} alt={`${card.name}, photo ${k + 2}`} loading="lazy" className="aspect-[4/5] w-full rounded-[28px] object-cover" />
        ))}

        {/* collage: one wide tile, a pair, or a tall tile beside a stacked pair (odd counts) */}
        {!!card.gallery?.length && (
          <div className="grid auto-rows-[11.5rem] grid-cols-2 gap-2">
            {card.gallery.map((t, k, all) => (
              <Tile
                key={t.src}
                {...t}
                className={all.length === 1 ? "col-span-2 row-span-2" : k === 0 && all.length % 2 === 1 ? "row-span-2" : ""}
              />
            ))}
          </div>
        )}

        {card.vibe && (
          <div className="rounded-[24px] border border-rose/25 bg-rose-soft p-5">
            <p className="flex items-center gap-2 text-[13px] font-semibold text-rose">
              <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-rose/60 motion-reduce:hidden" /><span className="relative size-2 rounded-full bg-rose" /></span>
              Right now
            </p>
            <p className="mt-1.5 font-display text-[20px] leading-snug text-ink">{card.vibe.text}</p>
            <p className="mt-2 text-[12px] text-ink-faint">{relativeTime(card.vibe.at)}{card.vibe.place ? ` · ${card.vibe.place}` : ""}</p>
          </div>
        )}

        {card.prompts?.map((p) => (
          <div key={p.q} className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
            <p className="text-[13px] font-semibold text-ink-faint">{p.q}</p>
            <p className="mt-1.5 font-display text-[22px] leading-snug text-ink">{p.a}</p>
          </div>
        ))}

        {!!card.films?.length && (
          <div className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
            <p className="text-[13px] font-semibold text-ink-faint">Would watch again</p>
            <ul className="mt-1.5 space-y-1 font-display text-[20px] leading-snug text-ink">
              {card.films.map((f) => <li key={f}>{f}</li>)}
            </ul>
          </div>
        )}

        {card.bio && (
          <div className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
            <p className="text-[13px] font-semibold text-ink-faint">About me</p>
            <p className="mt-1.5 font-display text-[20px] leading-snug text-ink">{card.bio}</p>
          </div>
        )}

        {card.interests.length > 0 && (
          <div className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
            <p className="text-[13px] font-semibold text-ink-faint">Into</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {card.interests.map((t) => (
                <span key={t} className="rounded-full bg-rose-soft px-3 py-1.5 text-[13px] font-semibold text-rose">{t}</span>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
          <p className="text-[13px] font-semibold text-ink-faint">You will find me around</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-[17px] leading-snug text-ink">
            <MapPin size={16} className="text-rose" /> {card.neighborhood}
          </p>
        </div>

        <ReportPhoto id={card.id} name={card.name} />
      </div>

      <div className="fixed inset-x-0 bottom-0 mx-auto flex max-w-[440px] items-center justify-center gap-5 bg-gradient-to-t from-bg via-bg/90 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8">
        <motion.button whileTap={{ scale: 0.9 }} transition={BTN_SPRING} onClick={onPass} className="btn-orb grid size-16 place-items-center rounded-full text-white" aria-label="Pass">
          <X size={28} strokeWidth={2.6} />
        </motion.button>
        <motion.button whileTap={likePaused ? undefined : { scale: 0.9 }} transition={BTN_SPRING} onClick={onLike} aria-disabled={likePaused || undefined} className={`btn-like flex h-16 items-center gap-2 rounded-full px-9 text-[17px] font-semibold text-white ${likePaused ? "opacity-35" : ""}`} aria-label={likePaused ? "I'd go, paused until you reply to your matches" : "I'd go"}>
          <Heart size={22} fill="currentColor" strokeWidth={0} /> I&apos;d go
        </motion.button>
      </div>
    </motion.div>
  );
}


function CardFace({ card, pick = 0, onShuffle, onCta, onHide, onInfo, bare }: { card: Card; pick?: number; onShuffle?: () => void; onCta?: (ad: FeedAd) => void; onHide?: () => void; onInfo?: (card: Card) => void; bare?: boolean }) {
  if (card.ad) {
    const ad = card.ad;
    return (
      // light paper with a wide photo: nothing about it should look like a person's card
      <div className="theme-day absolute inset-0 flex flex-col overflow-hidden rounded-[32px] bg-surface text-ink" style={{ boxShadow: "var(--shadow-card)" }}>
        <div className="flex shrink-0 items-center gap-2 py-3 pl-5 pr-3">
          <span className="rounded-md bg-ink px-2 py-0.5 text-[12px] font-semibold text-bg">Ad</span>
          <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-ink">{ad.business.name}</span>
          {onHide ? <span onPointerDown={(e) => e.stopPropagation()}><AdMenu ad={ad} onHide={onHide} /></span> : <span className="size-8" />}
        </div>
        <img src={ad.cover} alt="" className="min-h-0 w-full flex-1 object-cover" draggable={false} />
        <div className="shrink-0 p-5 [@media(max-height:700px)]:p-4">
          <h2 className="font-display text-[24px] [@media(max-height:700px)]:line-clamp-1 [@media(max-height:700px)]:text-[20px] font-semibold leading-tight text-ink">{ad.headline}</h2>
          {ad.body && <p className="mt-1.5 max-w-[34ch] text-[14.5px] leading-snug text-ink-soft [@media(max-height:700px)]:hidden">{ad.body}</p>}
          {ad.reason && ad.reason !== "Sponsored" && <p className="mt-1.5 text-[13px] text-ink-soft [@media(max-height:700px)]:hidden">{ad.reason}</p>}
          <button
            tabIndex={onCta ? undefined : -1}
            onClick={(e) => { e.stopPropagation(); onCta?.(ad); }}
            onPointerDown={(e) => e.stopPropagation()}
            className="press mt-4 h-12 w-full rounded-full bg-ink text-center [@media(max-height:700px)]:mt-3 [@media(max-height:700px)]:h-11 text-[15px] font-semibold text-bg"
          >
            {ad.ctaLabel}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden rounded-[32px] bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
     <div className="relative min-h-0 flex-1">
      <img src={card.photo} alt={card.name} className="absolute inset-0 h-full w-full object-cover object-[50%_20%]" draggable={false} />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0707] via-[#0b0707]/45 via-30% to-transparent to-55%" />
      {card.isNew && (
        <span className="absolute left-4 top-4 rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-semibold text-white backdrop-blur-md">New here</span>
      )}
      {onInfo && (
        <button
          onClick={(e) => { e.stopPropagation(); onInfo(card); }}
          onPointerDown={(e) => e.stopPropagation()}
          className="press absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-black/35 text-white shadow-[0_4px_14px_rgba(0,0,0,0.3)] ring-1 ring-white/20 backdrop-blur-md"
          aria-label="View profile"
        >
          <ChevronUp size={18} />
        </button>
      )}
      {/* the card behind already carries its name and info, so nothing pops in when it reaches the top */}
      {!bare && <div className="absolute inset-x-0 bottom-0 px-5 pb-4 pt-5 [@media(max-height:700px)]:pb-3">
        <div className="flex items-end gap-2">
          <h2 className="min-w-0 truncate font-display text-[36px] font-normal -mb-[0.22em] pb-[0.22em] leading-[0.95] text-white [@media(max-height:700px)]:text-[28px]">{card.name.split(" ")[0]}</h2>
          <span className="tnum font-display text-[27px] font-normal leading-[0.95] text-white/85">{card.age}</span>
          {card.verified && <Verified size={20} />}
        </div>
        {/* one line of facts, so the face stays clear */}
        <p className="mt-2 truncate text-[14px] font-medium text-white/90">
          {[card.neighborhood, card.distanceKm == null ? "" : card.distanceKm < 2 ? "under 2 km" : `${card.distanceKm} km`, card.details?.jobTitle || professionLabel(card.details?.profession)].filter(Boolean).join(" · ")}
        </p>
        {card.common?.[0] && (
          <p className="mt-2.5 inline-flex max-w-full items-center gap-1.5 rounded-full bg-rose/90 [@media(max-height:700px)]:hidden px-3 py-1.5 text-[12.5px] font-semibold text-white">
            <Sparkles size={13} className="shrink-0" /> <span className="truncate">{card.common[0]}</span>
            {card.common.length > 1 && <span className="shrink-0 text-white/75">+{card.common.length - 1}</span>}
          </p>
        )}
      </div>}
     </div>
      {card.evenings?.[pick] && (
        <EveningTicket
          evening={card.evenings[pick]}
          label={card.asked && pick === 0 ? `${card.name.split(" ")[0]} already said yes to this` : undefined}
          onShuffle={onShuffle}
          tight
          className="shrink-0 px-5 pb-4 pt-1.5"
        />
      )}
    </div>
  );
}

const HABIT_ICON = { drink: Wine, smoke: Cigarette, workout: Dumbbell, diet: Utensils } as const;

/** The facts people usually ask first, laid out so they don't have to. */
function Basics({ d }: { d?: DatingDetails }) {
  if (!d) return null;
  const rows: { Icon: typeof Briefcase; label: string; value: string }[] = [];
  if (d.jobTitle || d.profession) rows.push({ Icon: Briefcase, label: "Work", value: [d.jobTitle, d.jobTitle ? "" : professionLabel(d.profession)].filter(Boolean).join("") });
  if (intentOf(d.intent)) rows.push({ Icon: Heart, label: "Looking for", value: intentOf(d.intent)!.label });
  if (d.heightCm) rows.push({ Icon: Ruler, label: "Height", value: feetInches(d.heightCm) });
  if (d.languages?.length) rows.push({ Icon: Languages, label: "Speaks", value: d.languages.join(", ") });
  for (const k of HABIT_KEYS) if (d.habits?.[k]) rows.push({ Icon: HABIT_ICON[k], label: HABITS[k].label, value: d.habits[k]! });
  if (!rows.length) return null;
  return (
    <div className="grid grid-cols-2 gap-2">
      {rows.map(({ Icon, label, value }) => (
        <div key={label} className={`rounded-[20px] border border-white/[0.08] bg-white/[0.04] px-4 py-3 ${label === "Work" || label === "Speaks" ? "col-span-2" : ""}`}>
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-faint">
            <Icon size={13} /> {label}
          </p>
          <p className="mt-0.5 text-[15px] font-semibold leading-snug text-ink">{value}</p>
        </div>
      ))}
    </div>
  );
}

function Glass({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1.5 text-[12px] font-semibold text-white backdrop-blur-md">{children}</span>
  );
}

// Loading state shaped like the deck: a stacked card plus the action row.
function DeckSkeleton() {
  return (
    <div role="status" aria-label="Loading people near you" className="flex flex-col px-4 pt-2">
      <div className="flex items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <Skeleton className="size-7 rounded-full!" />
          <Skeleton className="h-6 w-28" />
        </div>
        <Skeleton className="h-7 w-24 rounded-full!" />
      </div>
      <div className="relative mx-auto h-[calc(100dvh-15.5rem)] max-h-[620px] w-full max-w-[400px]">
        <div className="absolute inset-0 translate-y-6 scale-[0.94] rounded-[32px] border border-line bg-surface opacity-60" />
        <div className="absolute inset-0 rounded-[32px] border border-line bg-surface" style={{ boxShadow: "var(--shadow-card)" }}>
          <div className="absolute inset-x-0 bottom-0 space-y-2.5 p-5">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3.5 w-2/3" />
            <div className="flex gap-1.5 pt-1">
              <Skeleton className="h-6 w-16 rounded-full!" />
              <Skeleton className="h-6 w-20 rounded-full!" />
              <Skeleton className="h-6 w-14 rounded-full!" />
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-[400px] items-center gap-2 py-4">
        <Skeleton className="size-12 rounded-full!" />
        <Skeleton className="h-14 flex-1 rounded-full!" />
        <Skeleton className="size-14 rounded-full!" />
        <Skeleton className="h-14 flex-[1.4] rounded-full!" />
      </div>
    </div>
  );
}

export default function DatingDiscover() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [i, setI] = useState(0);
  const [match, setMatch] = useState<MatchInfo | null>(null);
  const [myPhoto, setMyPhoto] = useState("");
  const [myHood, setMyHood] = useState("");
  const [ad, setAd] = useState<FeedAd | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [likedMe, setLikedMe] = useState(0);
  // joining asks only the basics; until work and a prompt are added, a quiet nudge sits above the deck
  const [cardGap, setCardGap] = useState(false);
  // joined before photos were needed: hidden from others until one is added
  const [noPhoto, setNoPhoto] = useState(false);
  // conversations where the other person is waiting on me; at the limit, likes pause (passing still works)
  const [yourTurn, setYourTurn] = useState(0);
  const likePaused = yourTurn >= YOUR_TURN_LIMIT;
  const [flying, setFlying] = useState(false);
  const [burst, setBurst] = useState<{ k: number; kind: "like" } | null>(null);
  const [reaction, setReaction] = useState<{ k: number; kind: ReactionKind } | null>(null);
  const [filters, setFilters] = useState<Filters | null>(null);
  const [myCity, setMyCity] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterErr, setFilterErr] = useState("");
  const [checking, setChecking] = useState(false);
  const [noneNew, setNoneNew] = useState(false);
  // the first load failed: say so and offer a retry, instead of claiming everyone was seen
  const [loadErr, setLoadErr] = useState(false);
  // likes of mine still waiting on an answer: decides what the empty deck says
  const [likesOut, setLikesOut] = useState(0);
  // a short line under the buttons when someone taps Like while likes are paused
  const [pausedHint, setPausedHint] = useState(""); // the line under the buttons: paused likes, or a swipe that did not go through
  const hintTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // today's five, then everyone else only if you ask for more
  const [today, setToday] = useState({ left: 0, of: 0 });
  const [more, setMore] = useState(false);
  // which of a person's evenings is showing; the ref is what a swipe sends
  const [picks, setPicks] = useState<Record<string, number>>({});
  const picked = useRef<Record<string, number>>({});
  const pickEvening = (id: string, k: number) => {
    picked.current[id] = k;
    setPicks({ ...picked.current });
  };
  /** Puts a fresh answer from the server on screen, from the first card. */
  function deal(d: { cards?: Card[]; today?: { left: number; of: number }; yourTurn?: number; likesOut?: number }) {
    exits.current = [];
    gone.current = [];
    sent.current.clear();
    setI(0);
    setMore(false);
    setCards(d.cards ?? []);
    setToday(d.today ?? { left: 0, of: 0 });
    setYourTurn(d.yourTurn ?? 0);
    setLikesOut(d.likesOut ?? 0);
  }
  const router = useRouter();
  const reduce = useReducedMotion();

  // how each card left the deck, so rewind can bring it back from the same side
  const exits = useRef<Exit[]>([]);
  const gone = useRef<Card[]>([]);
  const rewinding = useRef<Exit | null>(null);
  // always the latest render's i, rewind and hint, for a swipe request that fails after the card has moved on
  const live = useRef({ i: 0, rewind: (_skipServer?: boolean) => {}, hint: (_t: string) => {} });
  const busy = useRef(false);
  // the request each card's swipe sent, so a rewind can wait for it before undoing it
  const sent = useRef(new Map<string, Promise<unknown>>());
  // fades the LIKE / NOPE stamps in only while a finger is on the card
  const stampOn = useMotionValue(0);

  async function openMatchChat(targetId: string, plan = false) {
    try {
      const r = await fetch("/api/chat/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetId, kind: "dating" }),
      });
      const d = await r.json().catch(() => ({}));
      if (d.convoId) router.push(`/chat/${d.convoId}${plan ? "?plan=1" : ""}`);
      else {
        setMatch(null); // the overlay would cover the message
        live.current.hint(d.error || "Couldn't open the chat. Try again from Matches.");
      }
    } catch {
      setMatch(null);
      live.current.hint("Couldn't open the chat. Check your connection and try again.");
    }
  }

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  // +1 when grabbed on the top half, -1 on the bottom half: the card pivots around the finger
  const grab = useMotionValue(1);
  // A detent you can feel: one tick each time a dragged card crosses the like or pass line.
  const dragging = useRef(false);
  const zone = useRef(0);
  useMotionValueEvent(x, "change", (v) => {
    const z = v > 110 ? 1 : v < -110 ? -1 : 0;
    if (z !== zone.current) {
      zone.current = z;
      if (z && dragging.current) haptic("tick");
    }
  });
  function showPausedHint() {
    haptic("warning");
    showHint("Likes are paused until you reply.");
  }
  function showHint(text: string) {
    setPausedHint(text);
    clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setPausedHint(""), 4000);
  }
  useEffect(() => () => clearTimeout(hintTimer.current), []);
  const rotate = useTransform(() => (reduce ? 0 : (x.get() / 240) * 14 * grab.get()));
  // 0 at rest, 1 once the top card is far enough out to be committed
  const progress = useTransform(() => Math.min(1, Math.max(Math.abs(x.get()) / 160, Math.abs(y.get()) / 260)));

  const likeReach = useTransform(x, [30, 110], [0, 1]);
  const nopeReach = useTransform(x, [-110, -30], [1, 0]);
  const likeOp = useTransform(() => likeReach.get() * stampOn.get());
  const nopeOp = useTransform(() => nopeReach.get() * stampOn.get());
  const likeScale = useTransform(x, [30, 110], [0.85, 1]);
  const nopeScale = useTransform(x, [-110, -30], [1, 0.85]);
  const nopeTint = useTransform(x, [-160, 0], [1, 0]);
  const lift = useTransform(y, [-200, 0, 30], [1.04, 1, 0.98]);

  // cards behind rise up as the top one leaves; "after" ends where "next" starts, so the hand-off is seamless
  // the next card waits at 0.96 and springs to full size once it is on top
  const nextY = useTransform(progress, [0, 1], [24, 0]);
  const nextDim = useTransform(progress, [0, 1], [1, 0]);
  const afterScale = useTransform(progress, [0, 1], [0.9, 0.96]);
  const afterY = useTransform(progress, [0, 1], [46, 24]);
  // the action pill on the side you're dragging toward swells, so the buttons read the gesture too
  const passGrow = useTransform(x, [-140, 0], [1.07, 1], { clamp: true });
  const likeGrow = useTransform(x, [0, 140], [1, 1.07], { clamp: true });

  useEffect(() => {
    fetch("/api/dating/discover")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        setCards(d.cards ?? []);
        setToday(d.today ?? { left: 0, of: 0 });
        setYourTurn(d.yourTurn ?? 0);
        setLikesOut(d.likesOut ?? 0);
      })
      .catch(() => {
        setCards([]);
        setLoadErr(true);
      });
    fetch("/api/me/profile")
      .then((r) => r.json())
      .then((d) => {
        setMyPhoto(d.datingPhoto ?? "");
        setNoPhoto(d.hasDatingPhoto === false);
        setMyHood(d.neighborhood ?? "");
        setMyCity(d.city ?? "");
        if (d.seeking) {
          const base = { seeking: d.seeking, ageRange: d.ageRange, scope: d.scope };
          setFilters({ ...base, more: {} });
          // the extra filters live with the dating profile
          fetch("/api/dating/profile")
            .then((r) => r.json())
            .then((p) => {
              setFilters({ ...base, more: p.filters ?? {} });
              setCardGap(!p.details?.profession || !(p.prompts ?? []).some((x: { a?: string }) => x.a?.trim()));
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
    fetch("/api/dating/matches")
      .then((r) => r.json())
      .then((d) => setLikedMe(d.likedMeCount ?? 0))
      .catch(() => {});
    fetch("/api/ads/feed")
      .then((r) => r.json())
      .then((d) => {
        const l: FeedAd[] = d.ads ?? [];
        if (l.length) setAd(l[Math.floor(Math.random() * l.length)]);
      })
      .catch(() => {});
  }, []);

  // Runs after the new top card mounts but before paint: reset the drag values, or
  // (on rewind) park the card where it left and spring it back into the stack.
  useLayoutEffect(() => {
    const from = rewinding.current;
    rewinding.current = null;
    if (!from || reduce) {
      x.jump(0); // jump also stops anything still animating, e.g. the tail of a throw
      y.jump(0);
      return;
    }
    const w = window.innerWidth;
    grab.set(1);
    y.set(0);
    x.set((from === "like" ? 1 : -1) * (w + 120));
    const spring = { type: "spring", stiffness: 260, damping: 28 } as const;
    const a = animate(x, 0, spring);
    const b = animate(y, 0, spring);
    b.then(() => {
      busy.current = false;
      setFlying(false);
    });
    return () => {
      a.stop();
      b.stop();
    };
  }, [i, reduce, x, y, grab]);

  const commit = useCallback(
    (card: Card, action: Exit) => {
      if (card.ad) return; // sponsored card: swiping just dismisses it
      // a swipe the server never took: bring the card back (if it is still the last one) and say why
      const fail = async (why: string) => {
        await new Promise((r) => setTimeout(r, 60));
        for (let n = 0; n < 20 && busy.current; n++) await new Promise((r) => setTimeout(r, 100));
        const l = live.current;
        const last = !busy.current && gone.current[l.i - 1] === card;
        if (last) l.rewind(true);
        l.hint(last ? why : `${card.name.split(" ")[0]}: ${why}`);
      };
      const req = (async () => {
        try {
          const r = await fetch("/api/dating/discover", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ targetId: card.id, action, evening: action === "like" ? card.evenings?.[picked.current[card.id] ?? 0]?.id : undefined }),
          });
          const data = await r.json().catch(() => ({}));
          if (r.status === 409 && data.yourTurn != null) setYourTurn(data.yourTurn);
          if (!r.ok) {
            fail(r.status === 409 ? "Likes are paused until you reply." : typeof data.error === "string" && data.error ? data.error : `That ${action === "pass" ? "pass" : "like"} didn't go through.`);
            return;
          }
          if (r.ok && action !== "pass" && !data.matched) setLikesOut((n) => n + 1);
          if (data.matched && data.match) {
            haptic("success", "match");
            setMatch(data.match);
          }
        } catch {
          fail("You're offline, so that swipe didn't go through.");
        }
      })();
      sent.current.set(card.id, req);
    },
    []
  );

  // Throw the top card off-screen, carrying the finger's velocity into the spring, then advance.
  // From a button there is no finger, so the card plays the swipe itself: a small wind-up,
  // a lean that shows the stamp, a beat for it to land, then the throw.
  const fling = useCallback(
    (card: Card, action: Exit, velocity = 0, fromButton = false) => {
      if (busy.current) return;
      if (likePaused && action !== "pass" && !card.ad) {
        showPausedHint();
        animate(x, 0, { type: "spring", stiffness: 420, damping: 30 });
        return;
      }
      busy.current = true;
      setFlying(true);
      const sound = card.ad ? "tap" : action === "like" ? "like" : "nope";
      // a button plays the swipe first, so its sound waits for the stamp to land; the touch is felt now
      const delaySound = fromButton && !reduce;
      haptic("tap", delaySound ? null : sound);
      // from a button the reaction plays over the card as it leans; after a drag the card is already
      // gone, so the burst goes off on the button instead of on the face of the next person
      if (!card.ad && !reduce) {
        if (fromButton) setReaction((r) => ({ k: (r?.k ?? 0) + 1, kind: action }));
        else if (action !== "pass") setBurst((b) => ({ k: (b?.k ?? 0) + 1, kind: action }));
      }
      const dir = action === "pass" ? -1 : 1;
      const W = window.innerWidth + 200;
      const finish = () => {
        exits.current[i] = action;
        gone.current[i] = card;
        busy.current = false;
        setFlying(false);
        setI((v) => v + 1);
        commit(card, action);
      };
      if (reduce) {
        animate(x, dir * W, { duration: 0.18 }).then(finish);
        return;
      }
      (async () => {
        if (fromButton) {
          grab.set(1);
          const lean = { duration: 0.26, ease: [0.22, 1, 0.36, 1] } as const;
          await animate(x, -dir * 14, { duration: 0.09, ease: "easeOut" }); // wind-up
          sfx(sound); // in step with the lean and the reaction pop
          await Promise.all([animate(x, dir * 135, lean), animate(y, dir > 0 ? -12 : 14, lean)]);
          await new Promise((r) => setTimeout(r, 110)); // let the stamp land
          velocity = dir * 1500;
        }
        // about 300 ms out of the deck
        const spring = { type: "spring", velocity, stiffness: 260, damping: 28, restDelta: 30, restSpeed: 600 } as const;
        // a yes lifts away, a pass drops out of the deck
        animate(y, dir > 0 ? -90 : 160, { duration: 0.3, ease: [0.4, 0, 1, 1] });
        await animate(x, dir * W, spring);
        finish();
      })();
    },
    [x, y, grab, i, reduce, commit, likePaused]
  );

  function rewind(skipServer = false) {
    if (i === 0 || busy.current) return;
    haptic("tap", "open");
    // undo it on the server too, once the swipe's own request has landed
    const back = gone.current[i - 1];
    if (back && !back.ad && !skipServer) {
      const prev = sent.current.get(back.id) ?? Promise.resolve();
      sent.current.delete(back.id);
      const wasLike = exits.current[i - 1] !== "pass";
      prev
        .then(() =>
          fetch("/api/dating/discover", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ targetId: back.id, action: "undo" }),
          }),
        )
        .then((r) => r.json())
        .then((d) => d.undone && wasLike && setLikesOut((n) => Math.max(0, n - 1)))
        .catch(() => {});
    }
    busy.current = true;
    setFlying(true);
    rewinding.current = exits.current[i - 1] ?? "pass";
    if (reduce) {
      busy.current = false;
      setFlying(false);
    }
    setI((v) => v - 1);
  }

  live.current = { i, rewind, hint: showHint };

  function tapLike(card: Card) {
    if (busy.current) return;
    if (likePaused) return showPausedHint();
    setBurst((b) => ({ k: (b?.k ?? 0) + 1, kind: "like" }));
    fling(card, "like", 0, true);
  }

  // Inject a sponsored card into the deck after every 6 profiles.
  const deck = useMemo(() => {
    if (!cards) return null;
    // the five picked for you come without ads
    if (!more) return cards.slice(0, today.left);
    if (!ad) return cards;
    const out: Card[] = [];
    cards.forEach((c, idx) => {
      out.push(c);
      if ((idx + 1) % 6 === 0) {
        out.push({ id: `ad-${ad.id}-${idx}`, name: "", age: 0, neighborhood: "", distanceKm: null, interests: [], bio: "", photo: ad.cover, verified: false, ad });
      }
    });
    return out;
  }, [cards, ad, more, today.left]);

  const opening = useRef(false);
  const onAdCta = useCallback(
    async (a: FeedAd) => {
      if (opening.current) return;
      opening.current = true;
      await openAd(a, router.push);
      opening.current = false;
    },
    [router]
  );

  /** "Hide this ad": take it out of the deck, and keep your place and what you can undo. */
  function dropAd() {
    const past = gone.current.slice(0, i).map((c, j) => ({ c, e: exits.current[j] })).filter((z) => !z.c.ad);
    gone.current = past.map((z) => z.c);
    exits.current = past.map((z) => z.e);
    setAd(null);
    setI(past.length);
  }

  function onDragStart(e: PointerEvent | MouseEvent | TouchEvent) {
    dragging.current = true;
    stampOn.set(1);
    const el = (e.target as HTMLElement | null)?.closest("[data-top-card]");
    const pt = "touches" in e ? e.touches[0] : e;
    if (el && pt) {
      const r = el.getBoundingClientRect();
      grab.set(pt.clientY < r.top + r.height / 2 ? 1 : -1);
    }
  }

  function onDragEnd(_e: unknown, info: PanInfo) {
    dragging.current = false;
    animate(stampOn, 0, { duration: 0.15 });
    const top = deck?.[i];
    if (!top) return;
    const { offset, velocity } = info;
    // a quick flick commits even when the distance is short
    if (offset.x > 110 || (velocity.x > 450 && offset.x > 16)) fling(top, "like", velocity.x);
    else if (offset.x < -110 || (velocity.x < -450 && offset.x < -16)) fling(top, "pass", velocity.x);
    else animate(x, 0, { type: "spring", velocity: velocity.x, stiffness: 420, damping: 30 });
  }

  if (deck === null) return <DeckSkeleton />;

  const top = deck[i];
  const next = deck[i + 1];
  const after = deck[i + 2];
  const done = !top;

  return (
    // fills the screen above the tab bar; the card takes what is left, so the buttons always fit
    <div className="flex h-[calc(100dvh-9rem-env(safe-area-inset-bottom)-env(safe-area-inset-top))] min-h-[26rem] flex-col px-4 pt-2">
      <header className="flex shrink-0 items-end justify-between pb-3">
        <div>
          <h1 className="font-display text-[30px] font-semibold leading-none text-ink">{more ? "More people" : "Today's five"}</h1>
          <p className="mt-1 text-[13px] text-ink-soft">{more || done ? (myHood ? `Around ${myHood}` : "People near you") : <><span className="tnum">{today.of - today.left + i + 1}</span> of <span className="tnum">{today.of}</span>, picked for you</>}</p>
        </div>
        <div className="flex items-center gap-2">
        {likedMe > 0 && (
          <button onClick={() => router.push("/dating/matches")} className="press flex h-10 items-center gap-1.5 rounded-full bg-rose-soft px-3.5 text-[13px] font-semibold text-rose">
            <Heart size={13} fill="currentColor" />
            <span><span className="tnum">{likedMe}</span> {likedMe === 1 ? "likes" : "like"} you</span>
          </button>
        )}
          <button
            onClick={() => filters && setFiltersOpen(true)}
            aria-label="Filters"
            className="press grid size-10 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-ink"
          >
            <SlidersHorizontal size={17} />
          </button>
        </div>
      </header>
      {(noPhoto || (cardGap && done)) && !likePaused && (
        <button
          onClick={() => router.push("/dating/profile")}
          className="press pop-in mb-3 flex shrink-0 items-center gap-3 rounded-[22px] border border-line bg-surface px-4 py-2.5 text-left"
        >
          <Sparkles size={16} className="shrink-0 text-rose" />
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold leading-snug text-ink">{noPhoto ? "Add your photo to be seen" : "Finish your card"}</span>
            <span className="block text-[12px] text-ink-soft [@media(max-height:700px)]:hidden">{noPhoto ? "Nobody sees your card until it has a photo of you." : "Add your work and one prompt. Cards with both get more replies."}</span>
          </span>
          <span className="shrink-0 text-[13px] font-semibold text-rose">Add</span>
        </button>
      )}
      {likePaused && (
        <div role="status" className="pop-in mb-3 flex shrink-0 items-center gap-3 rounded-[22px] border border-line bg-surface px-4 py-2.5 [@media(max-height:700px)]:py-2">
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold leading-snug text-ink [@media(max-height:700px)]:text-[13px]">
              <span className="tnum">{yourTurn}</span> people waiting on a reply
            </p>
            <p className="mt-0.5 text-[12px] text-ink-soft [@media(max-height:700px)]:hidden">Go be charming, then come back. Passing still works.</p>
          </div>
          <button
            onClick={() => router.push("/dating/matches#chats")}
            className="press inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose px-3.5 py-2 text-[13px] font-semibold text-white"
          >
            <MessageCircle size={14} /> Matches
          </button>
        </div>
      )}
      {filterErr && (
        <p role="alert" className="mb-3 shrink-0 rounded-[18px] border border-line bg-surface px-4 py-2.5 text-[13px] text-ink-soft">
          {filterErr}
        </p>
      )}
      <AnimatePresence>
        {filtersOpen && filters && (
          <DatingFilters
            initial={filters}
            city={myCity}
            onClose={() => setFiltersOpen(false)}
            onApply={async (f) => {
              setFiltersOpen(false);
              const old = filters;
              setFilters(f);
              setFilterErr("");
              const { more, ...basics } = f;
              const send = (url: string, body: unknown) =>
                fetch(url, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.ok, () => false);
              const oks = await Promise.all([send("/api/me/profile", basics), send("/api/dating/profile", { filters: more })]);
              if (oks.includes(false)) {
                // one of the two saves failed: put the old filters back (the deck still matches them) and say so
                setFilters(old);
                setFilterErr("Couldn't save your filters. They're back to how they were.");
                if (oks.includes(true) && old) {
                  const { more: om, ...ob } = old;
                  await Promise.all([send("/api/me/profile", ob), send("/api/dating/profile", { filters: om })]);
                }
                return;
              }
              deal(await fetch("/api/dating/discover?refill=1").then((r) => r.json()).catch(() => ({})));
            }}
          />
        )}
      </AnimatePresence>

      <div className="relative mx-auto min-h-0 w-full max-w-[400px] flex-1 [max-height:620px]">
        {reaction && <Reaction key={reaction.k} kind={reaction.kind} />}
        {done && loadErr ? (
          <div className="pop-in absolute inset-0 grid place-items-center rounded-[32px] border border-line bg-surface text-center">
            <div className="px-8">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-rose-soft text-rose">
                <RefreshCw size={26} />
              </span>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink">Couldn&apos;t load people</h2>
              <p className="mt-1.5 text-sm text-ink-soft">Check your connection and try again.</p>
              <button
                disabled={checking}
                onClick={async () => {
                  setChecking(true);
                  const d = await fetch("/api/dating/discover").then((r) => (r.ok ? r.json() : null)).catch(() => null);
                  setChecking(false);
                  if (!d) return haptic("warning");
                  setLoadErr(false);
                  deal(d);
                }}
                className="press mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-bg"
              >
                <RefreshCw size={15} className={checking ? "animate-spin" : ""} /> {checking ? "Trying" : "Try again"}
              </button>
            </div>
          </div>
        ) : done && !more && cards!.length > today.left ? (
          // a real ending, so there's a reason to answer people and a reason to come back
          <div className="pop-in absolute inset-0 grid place-items-center rounded-[32px] border border-line bg-surface text-center">
            <div className="px-8">
              <h2 className="font-display text-[28px] font-semibold leading-tight text-ink text-balance">That&apos;s your five for today</h2>
              <p className="mx-auto mt-2 max-w-[30ch] text-[15px] leading-relaxed text-ink-soft">{likesOut > 0 ? "If someone you'd go out with says yes too, you'll both know. Five new people come at midnight." : "Five new people come at midnight."}</p>
              <button onClick={() => router.push("/dating/matches")} className="press mt-6 h-12 w-full rounded-full bg-rose text-[15px] font-semibold text-white">{likedMe > 0 ? "See who'd go out with you" : "Go to your matches"}</button>
              <button onClick={() => { haptic("tap"); exits.current = []; gone.current = []; setCards((c) => c && c.slice(today.left)); setToday((t) => ({ ...t, left: 0 })); setI(0); setMore(true); }} className="press mt-2 h-12 w-full rounded-full text-[15px] font-semibold text-ink-soft">Show me more people</button>
              {i > 0 && <button onClick={() => rewind()} className="press mt-1 inline-flex h-11 items-center gap-2 px-4 text-[14px] font-semibold text-ink-soft"><RotateCcw size={15} /> Undo the last one</button>}
            </div>
          </div>
        ) : done ? (
          <div className="pop-in absolute inset-0 grid place-items-center rounded-[32px] border border-line bg-surface text-center">
            <div className="px-8">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-rose-soft text-rose">
                <Sparkles size={26} />
              </span>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink">You have seen everyone nearby</h2>
              <p className="mt-1.5 text-sm text-ink-soft">
                {likesOut > 0
                  ? "When someone you'd go out with says yes too, they land in Matches."
                  : "No one new around you right now. Widen your filters or check back later."}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {i > 0 && (
                  <button onClick={() => rewind()} className="press inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2.5 text-sm font-semibold text-ember">
                    <RotateCcw size={15} /> Undo
                  </button>
                )}
                <button
                  onClick={() => filters && setFiltersOpen(true)}
                  className="press inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-bg"
                >
                  <SlidersHorizontal size={15} /> Widen filters
                </button>
                <button
                  disabled={checking}
                  onClick={async () => {
                    setChecking(true);
                    setNoneNew(false);
                    const [d] = await Promise.all([
                      fetch("/api/dating/discover").then((r) => r.json()).catch(() => ({ cards: [] })),
                      new Promise((r) => setTimeout(r, 700)), // long enough to read as a real check
                    ]);
                    setChecking(false);
                    if (d.cards?.length) {
                      // success only when someone new turned up; the same faces again is just a tick
                      const seen = new Set((cards ?? []).map((c) => c.id));
                      const someoneNew = (d.cards as Card[]).some((c) => !seen.has(c.id));
                      haptic(someoneNew ? "success" : "tick", someoneNew ? undefined : "tick");
                      deal(d);
                      setMore(!d.today?.left);
                    } else {
                      setLikesOut(d.likesOut ?? 0);
                      haptic("tick", "tick");
                      setNoneNew(true);
                    }
                  }}
                  className="press inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink"
                >
                  <RefreshCw size={15} className={checking ? "animate-spin" : ""} /> {checking ? "Checking" : "Check again"}
                </button>
              </div>
              <AnimatePresence>
                {noneNew && (
                  <motion.p
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-4 text-[13px] text-ink-faint"
                  >
                    No one new yet. A wider age range or any city brings more people.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
        ) : (
          <>
            {after && (
              <motion.div key={`after-${after.id}`} className="pointer-events-none absolute inset-0" style={{ scale: afterScale, y: afterY }}>
                <CardFace card={after} pick={picks[after.id]} bare />
                <div className="absolute inset-0 rounded-[32px] bg-bg/55" />
              </motion.div>
            )}
            {next && (
              <motion.div key={`next-${next.id}`} className="pointer-events-none absolute inset-0" style={{ scale: 0.96, y: nextY }}>
                <CardFace card={next} pick={picks[next.id]} />
                <motion.div style={{ opacity: nextDim }} className="absolute inset-0 rounded-[32px] bg-bg/45" />
              </motion.div>
            )}
            <motion.div
              key={top.id}
              data-top-card
              className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
              style={{ x, y, rotate, scale: lift }}
              drag={flying ? false : "x"}
              dragMomentum={false}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
            >
              {/* the card that just came up from behind springs from 0.96 to full size */}
              <motion.div
                className="absolute inset-0"
                initial={reduce ? false : { scale: 0.96 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              >
                <CardFace card={top} pick={picks[top.id]} onShuffle={(top.evenings?.length ?? 0) > 1 ? () => { haptic("tick"); pickEvening(top.id, ((picks[top.id] ?? 0) + 1) % top.evenings!.length); } : undefined} onCta={onAdCta} onHide={dropAd} onInfo={() => setDetailOpen(true)} />
              </motion.div>
              {!top.ad && (
                <>
                  <motion.div style={{ opacity: nopeTint }} className="pointer-events-none absolute inset-0 rounded-[32px] bg-gradient-to-bl from-bg/70 via-bg/25 to-transparent" />
                  <motion.div
                    style={{ opacity: likeOp, scale: likeScale }}
                    className="pointer-events-none absolute left-6 top-9 -rotate-[14deg] rounded-xl border-[3px] border-rose bg-bg/30 px-3.5 py-1 font-display text-[2rem] font-semibold uppercase tracking-[0.08em] text-rose backdrop-blur-sm"
                  >
                    I&apos;d go
                  </motion.div>
                  <motion.div
                    style={{ opacity: nopeOp, scale: nopeScale }}
                    className="pointer-events-none absolute right-6 top-9 rotate-[14deg] rounded-xl border-[3px] border-white/90 bg-bg/30 px-3.5 py-1 font-display text-[2rem] font-semibold uppercase tracking-[0.08em] text-white backdrop-blur-sm"
                  >
                    Pass
                  </motion.div>
                </>
              )}
            </motion.div>
          </>
        )}
      </div>

      {top?.ad && (
        // no heart, no cross: you can't like or turn down an advert
        <div className="relative mx-auto flex h-24 w-full max-w-[400px] shrink-0 items-center justify-center [@media(max-height:700px)]:h-[88px]">
          <button onClick={() => fling(top, "pass", 0, true)} className="press flex h-12 items-center gap-2 rounded-full border border-line-strong px-7 text-[15px] font-semibold text-ink">
            Skip ad <ArrowRight size={17} />
          </button>
        </div>
      )}
      {!done && !top.ad && (
        <div className="relative mx-auto flex w-full max-w-[400px] shrink-0 items-center justify-center gap-4 py-4 [@media(max-height:700px)]:py-3">
          <AnimatePresence>
            {pausedHint && (
              <motion.p
                role="status"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                className="pointer-events-none absolute inset-x-0 -top-9 z-30 mx-auto w-max max-w-full rounded-full bg-ink px-3.5 py-2 text-center text-[12.5px] font-semibold text-bg"
                style={{ boxShadow: "var(--shadow-pop)" }}
              >
                {pausedHint}
              </motion.p>
            )}
          </AnimatePresence>
          <motion.button
            onClick={() => rewind()}
            disabled={i === 0}
            whileTap={i === 0 ? undefined : { scale: 0.86, rotate: -40 }}
            transition={BTN_SPRING}
            className="btn-orb grid size-11 shrink-0 place-items-center rounded-full text-ink-soft transition-opacity disabled:opacity-30"
            aria-label="Rewind"
          >
            <RotateCcw size={18} strokeWidth={2.2} />
          </motion.button>
          <motion.div style={{ scale: passGrow }}>
            <motion.button
              onClick={() => fling(top, "pass", 0, true)}
              whileTap={{ scale: 0.9 }}
              transition={BTN_SPRING}
              className="btn-orb grid size-16 place-items-center rounded-full text-white"
              aria-label="Pass"
            >
              <X size={28} strokeWidth={2.6} />
            </motion.button>
          </motion.div>
          <motion.div style={{ scale: likeGrow }} className="min-w-0 flex-1">
            <motion.button
              onClick={() => tapLike(top)}
              aria-disabled={likePaused || undefined}
              whileTap={likePaused ? undefined : { scale: 0.9 }}
              transition={BTN_SPRING}
              className={`btn-like relative flex h-16 w-full items-center justify-center gap-2 rounded-full text-[18px] font-semibold text-white transition-opacity ${likePaused ? "opacity-35" : ""}`}
              aria-label={likePaused ? "I'd go, paused until you reply to your matches" : "I'd go"}
            >
              <Heart size={22} fill="currentColor" strokeWidth={0} /> I&apos;d go
              {burst?.kind === "like" && !reduce && <LikeBurst key={burst.k} color="#fff" />}
            </motion.button>
          </motion.div>
        </div>
      )}

      <AnimatePresence>
        {detailOpen && top && !top.ad && (
          <ProfileSheet
            card={top}
            pick={picks[top.id] ?? 0}
            onPick={(k) => pickEvening(top.id, k)}
            likePaused={likePaused}
            onClose={() => setDetailOpen(false)}
            onPass={() => { setDetailOpen(false); fling(top, "pass", 0, true); }}
            onLike={() => { setDetailOpen(false); fling(top, "like", 0, true); }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {match && <MatchOverlay match={match} myPhoto={myPhoto} onClose={() => setMatch(null)} onChat={(plan) => openMatchChat(match.id, plan)} />}
      </AnimatePresence>
    </div>
  );
}
