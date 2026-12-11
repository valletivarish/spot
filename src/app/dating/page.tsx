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
import { Heart, X, BadgeCheck, MapPin, RotateCcw, Sparkles, ChevronUp, Star, SlidersHorizontal, MessageCircle } from "lucide-react";
import type { FeedAd } from "@/components/SponsoredCard";
import { Skeleton } from "@/components/Skeleton";
import { LikeBurst } from "@/components/LikeBurst";
import { Reaction, type ReactionKind } from "@/components/Reaction";
import { DatingFilters, type Filters } from "@/components/DatingFilters";
import { haptic } from "@/lib/haptics";
import { YOUR_TURN_LIMIT } from "@/lib/dating";
import type { DatingPrompt } from "@/lib/types";

type Card = {
  id: string;
  name: string;
  age: number;
  neighborhood: string;
  distanceKm: number | null;
  interests: string[];
  bio: string;
  photo: string;
  verified: boolean;
  isNew?: boolean;
  prompts?: DatingPrompt[];
  ad?: FeedAd;
};

type Exit = "like" | "pass" | "super";

// iOS-style drawer curve: quick to respond, long gentle settle.
const DRAWER = [0.32, 0.72, 0, 1] as const;
const BTN_SPRING = { type: "spring", stiffness: 600, damping: 22 } as const;

// Rose-filled badge with a crisp white check (fill="currentColor" turned the check into a blob).
function Verified({ size = 20 }: { size?: number }) {
  return <BadgeCheck size={size} className="mb-1 shrink-0 text-white" fill="var(--rose)" aria-label="Verified" />;
}

// A full Hinge-style profile: real portrait, their own prompt answers, then cards derived from real data (no stock filler).
function ProfileSheet({ card, onClose, onPass, onLike, likePaused }: { card: Card; onClose: () => void; onPass: () => void; onLike: () => void; likePaused?: boolean }) {
  const controls = useDragControls();
  const reduce = useReducedMotion();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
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
            <div className="flex items-end gap-2.5">
              <h2 className="font-display text-[44px] font-normal leading-[0.9] text-white">{card.name}</h2>
              <span className="tnum font-display text-[32px] font-light leading-[0.9] text-white/55">{card.age}</span>
              {card.verified && <Verified size={22} />}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Glass><MapPin size={12} /> {card.neighborhood}</Glass>
              {card.distanceKm != null && <Glass><span className="tnum">{card.distanceKm} km</span></Glass>}
            </div>
          </div>
        </div>

        {card.prompts?.map((p) => (
          <div key={p.q} className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
            <p className="text-[13px] font-semibold text-ink-faint">{p.q}</p>
            <p className="mt-1.5 font-display text-[22px] leading-snug text-ink">{p.a}</p>
          </div>
        ))}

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
      </div>

      <div className="fixed inset-x-0 bottom-0 mx-auto flex max-w-[440px] items-center gap-2 bg-gradient-to-t from-bg via-bg/90 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8">
        <motion.button whileTap={{ scale: 0.92 }} transition={BTN_SPRING} onClick={onPass} className="grid h-14 flex-1 place-items-center rounded-full border border-white/10 bg-white/10 text-white backdrop-blur" aria-label="Pass">
          <X size={26} strokeWidth={2.4} />
        </motion.button>
        <motion.button whileTap={likePaused ? undefined : { scale: 0.92 }} transition={BTN_SPRING} onClick={onLike} disabled={likePaused} className="grid h-14 flex-[1.4] place-items-center rounded-full bg-gradient-to-r from-[#ff6a8b] to-rose-deep text-white disabled:opacity-35" style={{ boxShadow: likePaused ? undefined : "var(--shadow-rose)" }} aria-label={likePaused ? "Like, paused until you reply to your matches" : "Like"}>
          <Heart size={26} fill="currentColor" />
        </motion.button>
      </div>
    </motion.div>
  );
}

// Hearts drifting up behind the match screen: fixed values so every play looks the same.
const MATCH_HEARTS = [
  { x: 8, s: 0.7, d: 6.5, t: 0, sway: 14 },
  { x: 22, s: 1.1, d: 5.2, t: 1.4, sway: -10 },
  { x: 38, s: 0.6, d: 7.4, t: 0.6, sway: 18 },
  { x: 55, s: 0.9, d: 5.8, t: 2.2, sway: -16 },
  { x: 70, s: 1.2, d: 6.1, t: 0.3, sway: 12 },
  { x: 84, s: 0.7, d: 7.0, t: 1.8, sway: -14 },
  { x: 93, s: 1.0, d: 5.5, t: 3.0, sway: 10 },
];

// Cards waiting behind show only the photo. When one becomes the top card, its name,
// place and tags rise in one after another, so each new person arrives instead of appearing.
const ARRIVE = { hidden: {}, shown: { transition: { staggerChildren: 0.06, delayChildren: 0.12 } } };
const ARRIVE_ITEM = {
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] as const } },
};

function CardFace({ card, onCta, onInfo, bare }: { card: Card; onCta?: (ad: FeedAd) => void; onInfo?: (card: Card) => void; bare?: boolean }) {
  const reduce = useReducedMotion();
  const arrive = Boolean(onInfo) && !reduce; // only the top card plays it
  if (card.ad) {
    const ad = card.ad;
    return (
      <div className="absolute inset-0 overflow-hidden rounded-[32px] bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
        <img src={ad.cover} alt="" className="h-full w-full object-cover" draggable={false} />
        <div className="photo-scrim absolute inset-0" />
        <span className="absolute left-4 top-4 rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-semibold text-white backdrop-blur-md">Sponsored</span>
        <div className="absolute inset-x-0 bottom-0 p-5">
          <p className="text-[12px] font-semibold text-white/80">{ad.business.name}</p>
          <h2 className="mt-1 font-display text-[1.9rem] font-normal leading-tight text-white">{ad.headline}</h2>
          {ad.body && <p className="mt-1.5 max-w-[34ch] text-[14px] leading-snug text-white/80">{ad.body}</p>}
          {onCta && (
            <button
              onClick={(e) => { e.stopPropagation(); onCta(ad); }}
              onPointerDown={(e) => e.stopPropagation()}
              className="press mt-4 w-full rounded-full bg-white py-3 text-center text-[15px] font-semibold text-bg"
            >
              {ad.ctaLabel}
            </button>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[32px] bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
      <img src={card.photo} alt={card.name} className="h-full w-full object-cover" draggable={false} />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0707] via-[#0b0707]/45 via-35% to-transparent to-60%" />
      {card.isNew && (
        <span className="absolute left-4 top-4 rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-semibold text-white backdrop-blur-md">New here</span>
      )}
      {onInfo && (
        <button
          onClick={(e) => { e.stopPropagation(); onInfo(card); }}
          onPointerDown={(e) => e.stopPropagation()}
          className="press absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md"
          aria-label="View profile"
        >
          <ChevronUp size={18} />
        </button>
      )}
      {!bare && <motion.div className="absolute inset-x-0 bottom-0 p-5" variants={ARRIVE} initial={arrive ? "hidden" : false} animate="shown">
        <motion.div variants={ARRIVE_ITEM} className="flex items-end gap-2.5">
          <h2 className="font-display text-[48px] font-normal leading-[0.9] text-white">{card.name.split(" ")[0]}</h2>
          <span className="tnum font-display text-[34px] font-light leading-[0.9] text-white/55">{card.age}</span>
          {card.verified && <Verified size={22} />}
        </motion.div>
        <motion.div variants={ARRIVE_ITEM} className="mt-3 flex flex-wrap gap-1.5">
          <Glass><MapPin size={12} /> {card.neighborhood}</Glass>
          {card.distanceKm != null && <Glass><span className="tnum">{card.distanceKm} km</span></Glass>}
        </motion.div>
        {card.bio && <motion.p variants={ARRIVE_ITEM} className="mt-3 line-clamp-2 max-w-[34ch] text-[14px] leading-snug text-white/80">{card.bio}</motion.p>}
        {card.interests.length > 0 && (
          <motion.div variants={ARRIVE_ITEM} className="mt-3 flex flex-wrap gap-1.5">
            {card.interests.map((t) => (
              <span key={t} className="rounded-full border border-white/15 px-2.5 py-1 text-[12px] font-medium text-white/85">
                {t}
              </span>
            ))}
          </motion.div>
        )}
      </motion.div>}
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
    <div role="status" aria-label="Loading people near you" className="flex flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))]">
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
  const [match, setMatch] = useState<{ id: string; name: string; photo: string } | null>(null);
  const [myPhoto, setMyPhoto] = useState("");
  const [myHood, setMyHood] = useState("");
  const [ad, setAd] = useState<FeedAd | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [likedMe, setLikedMe] = useState(0);
  // conversations where the other person is waiting on me; at the limit, likes pause (passing still works)
  const [yourTurn, setYourTurn] = useState(0);
  const likePaused = yourTurn >= YOUR_TURN_LIMIT;
  const [flying, setFlying] = useState(false);
  const [burst, setBurst] = useState<{ k: number; kind: "like" | "super" } | null>(null);
  const [reaction, setReaction] = useState<{ k: number; kind: ReactionKind } | null>(null);
  const [filters, setFilters] = useState<Filters | null>(null);
  const [myCity, setMyCity] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [noneNew, setNoneNew] = useState(false);
  const router = useRouter();
  const reduce = useReducedMotion();

  // how each card left the deck, so rewind can bring it back from the same side
  const exits = useRef<Exit[]>([]);
  const rewinding = useRef<Exit | null>(null);
  const busy = useRef(false);

  async function openMatchChat(targetId: string) {
    const r = await fetch("/api/chat/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ targetId, kind: "dating" }),
    });
    const d = await r.json();
    if (d.convoId) router.push(`/chat/${d.convoId}`);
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
  const rotate = useTransform(() => (reduce ? 0 : (x.get() / 240) * 14 * grab.get()));
  // 0 at rest, 1 once the top card is far enough out to be committed
  const progress = useTransform(() => Math.min(1, Math.max(Math.abs(x.get()) / 160, Math.abs(y.get()) / 260)));

  const likeOp = useTransform(x, [30, 110], [0, 1]);
  const nopeOp = useTransform(x, [-110, -30], [1, 0]);
  const superOp = useTransform(y, [-170, -50], [1, 0]);
  const likeScale = useTransform(x, [30, 110], [0.85, 1]);
  const nopeScale = useTransform(x, [-110, -30], [1, 0.85]);
  const likeTint = useTransform(x, [0, 160], [0, 1]);
  const nopeTint = useTransform(x, [-160, 0], [1, 0]);
  const superTint = useTransform(y, [-200, -20], [1, 0]);
  const lift = useTransform(y, [-200, 0, 30], [1.04, 1, 0.98]);

  // cards behind rise up as the top one leaves; "after" ends where "next" starts, so the hand-off is seamless
  const nextScale = useTransform(progress, [0, 1], [0.94, 1]);
  const nextY = useTransform(progress, [0, 1], [24, 0]);
  const nextDim = useTransform(progress, [0, 1], [1, 0]);
  const afterScale = useTransform(progress, [0, 1], [0.88, 0.94]);
  const afterY = useTransform(progress, [0, 1], [46, 24]);
  // the action pill on the side you're dragging toward swells, so the buttons read the gesture too
  const passGrow = useTransform(x, [-140, 0], [1.07, 1], { clamp: true });
  const likeGrow = useTransform(x, [0, 140], [1, 1.07], { clamp: true });

  useEffect(() => {
    fetch("/api/dating/discover")
      .then((r) => r.json())
      .then((d) => {
        setCards(d.cards ?? []);
        setYourTurn(d.yourTurn ?? 0);
      })
      .catch(() => setCards([]));
    fetch("/api/me/profile")
      .then((r) => r.json())
      .then((d) => {
        setMyPhoto(d.photo ?? "");
        setMyHood(d.neighborhood ?? "");
        setMyCity(d.city ?? "");
        if (d.seeking) setFilters({ seeking: d.seeking, ageRange: d.ageRange, scope: d.scope });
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
    if (from === "super") {
      x.set(0);
      y.set(-(window.innerHeight + 200));
    } else {
      y.set(0);
      x.set((from === "like" ? 1 : -1) * (w + 120));
    }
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
    async (card: Card, action: "like" | "pass") => {
      if (card.ad) return; // sponsored card: swiping just dismisses it
      try {
        const r = await fetch("/api/dating/discover", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ targetId: card.id, action }),
        });
        const data = await r.json();
        if (r.status === 409) setYourTurn(data.yourTurn ?? YOUR_TURN_LIMIT);
        if (data.matched && data.match) {
          haptic("success", "match");
          setMatch({ id: data.match.id, name: data.match.name, photo: data.match.photo });
        }
      } catch {}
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
        haptic("warning");
        animate(x, 0, { type: "spring", stiffness: 420, damping: 30 });
        return;
      }
      busy.current = true;
      setFlying(true);
      const isSuper = action === "super";
      haptic(isSuper ? "heavy" : "tap", card.ad ? "tap" : isSuper ? "super" : action === "like" ? "like" : "nope");
      if (!card.ad && !reduce) setReaction((r) => ({ k: (r?.k ?? 0) + 1, kind: action }));
      const dir = action === "pass" ? -1 : 1;
      const W = window.innerWidth + 200;
      const H = window.innerHeight + 200;
      const finish = () => {
        exits.current[i] = action;
        busy.current = false;
        setFlying(false);
        setI((v) => v + 1);
        commit(card, isSuper ? "like" : action === "like" ? "like" : "pass");
      };
      if (reduce) {
        animate(isSuper ? y : x, isSuper ? -H : dir * W, { duration: 0.18 }).then(finish);
        return;
      }
      (async () => {
        if (fromButton) {
          grab.set(1);
          const lean = { duration: 0.26, ease: [0.22, 1, 0.36, 1] } as const;
          if (isSuper) {
            await animate(y, 18, { duration: 0.1, ease: "easeOut" }); // crouch
            await animate(y, -190, lean); // rise, glow and stamp
          } else {
            await animate(x, -dir * 14, { duration: 0.09, ease: "easeOut" }); // wind-up
            await Promise.all([animate(x, dir * 135, lean), animate(y, dir > 0 ? -12 : 14, lean)]);
          }
          await new Promise((r) => setTimeout(r, 110)); // let the stamp land
          velocity = isSuper ? -1900 : dir * 1500;
        }
        const spring = { type: "spring", velocity, stiffness: 240, damping: 30, restDelta: 30, restSpeed: 600 } as const;
        if (isSuper) {
          animate(x, 0, { duration: 0.15 });
          await animate(y, -H, spring);
        } else {
          // a like lifts away, a nope drops out of the deck
          animate(y, dir > 0 ? -90 : 160, { duration: 0.45, ease: [0.4, 0, 1, 1] });
          await animate(x, dir * W, spring);
        }
        finish();
      })();
    },
    [x, y, grab, i, reduce, commit, likePaused]
  );

  function rewind() {
    if (i === 0 || busy.current) return;
    haptic("tap", "open");
    busy.current = true;
    setFlying(true);
    rewinding.current = exits.current[i - 1] ?? "pass";
    if (reduce) {
      busy.current = false;
      setFlying(false);
    }
    setI((v) => v - 1);
  }

  function tapLike(card: Card, kind: "like" | "super") {
    if (busy.current) return;
    if (likePaused) return fling(card, kind); // just the warning tick
    setBurst((b) => ({ k: (b?.k ?? 0) + 1, kind }));
    fling(card, kind, 0, true);
  }

  // Inject a sponsored card into the deck after every 6 profiles.
  const deck = useMemo(() => {
    if (!cards) return null;
    if (!ad) return cards;
    const out: Card[] = [];
    cards.forEach((c, idx) => {
      out.push(c);
      if ((idx + 1) % 6 === 0) {
        out.push({ id: `ad-${ad.id}-${idx}`, name: "", age: 0, neighborhood: "", distanceKm: null, interests: [], bio: "", photo: ad.cover, verified: false, ad });
      }
    });
    return out;
  }, [cards, ad]);

  const openAd = useCallback(
    async (a: FeedAd) => {
      let href = a.ctaHref || "/";
      try {
        const r = await fetch(`/api/ads/${a.id}/click`, { method: "POST" });
        const d = await r.json();
        href = d.ctaHref || href;
      } catch {}
      if (/^https?:\/\//.test(href)) window.open(href, "_blank");
      else router.push(href);
    },
    [router]
  );

  useEffect(() => {
    if (!match) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMatch(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [match]);

  function onDragStart(e: PointerEvent | MouseEvent | TouchEvent) {
    dragging.current = true;
    const el = (e.target as HTMLElement | null)?.closest("[data-top-card]");
    const pt = "touches" in e ? e.touches[0] : e;
    if (el && pt) {
      const r = el.getBoundingClientRect();
      grab.set(pt.clientY < r.top + r.height / 2 ? 1 : -1);
    }
  }

  function onDragEnd(_e: unknown, info: PanInfo) {
    dragging.current = false;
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
    <div className="flex flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-end justify-between pb-3">
        <div>
          <h1 className="font-display text-[30px] font-semibold leading-none text-ink">Discover</h1>
          <p className="mt-1 text-[13px] text-ink-faint">{myHood ? `Around ${myHood}` : "People near you"}</p>
        </div>
        <div className="flex items-center gap-2">
        {likedMe > 0 && (
          <button onClick={() => router.push("/dating/matches")} className="press flex h-10 items-center gap-1.5 rounded-full bg-rose-soft px-3.5 text-[13px] font-semibold text-rose">
            <Heart size={13} fill="currentColor" />
            <span><span className="tnum">{likedMe}</span> like{likedMe === 1 ? "" : "s"} you</span>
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
      {likePaused && (
        <div role="status" className="pop-in mb-3 flex items-center gap-3 rounded-[22px] border border-line bg-surface px-4 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold text-ink">
              You&apos;ve got <span className="tnum">{yourTurn}</span> people waiting on a reply
            </p>
            <p className="mt-0.5 text-[12px] text-ink-soft">Go be charming, then come back. Passing still works.</p>
          </div>
          <button
            onClick={() => router.push("/dating/matches")}
            className="press inline-flex shrink-0 items-center gap-1.5 rounded-full bg-rose px-3.5 py-2 text-[13px] font-semibold text-white"
          >
            <MessageCircle size={14} /> Matches
          </button>
        </div>
      )}
      <AnimatePresence>
        {filtersOpen && filters && (
          <DatingFilters
            initial={filters}
            city={myCity}
            onClose={() => setFiltersOpen(false)}
            onApply={async (f) => {
              setFiltersOpen(false);
              setFilters(f);
              await fetch("/api/me/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(f) }).catch(() => {});
              const d = await fetch("/api/dating/discover").then((r) => r.json()).catch(() => ({}));
              exits.current = [];
              setI(0);
              setCards(d.cards ?? []);
            }}
          />
        )}
      </AnimatePresence>

      <div className={`relative mx-auto ${likePaused ? "h-[calc(100dvh-22.5rem)]" : "h-[calc(100dvh-15.5rem)]"} max-h-[620px] w-full max-w-[400px]`}>
        {reaction && <Reaction key={reaction.k} kind={reaction.kind} />}
        {done ? (
          <div className="pop-in absolute inset-0 grid place-items-center rounded-[32px] border border-line bg-surface text-center">
            <div className="px-8">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-rose-soft text-rose">
                <Sparkles size={26} />
              </span>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink">You have seen everyone nearby</h2>
              <p className="mt-1.5 text-sm text-ink-soft">Your likes are out there. When someone likes you back, they land in Matches.</p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {i > 0 && (
                  <button onClick={rewind} className="press inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2.5 text-sm font-semibold text-ember">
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
                      haptic("success");
                      exits.current = [];
                      setI(0);
                      setCards(d.cards);
                    } else {
                      haptic("tick");
                      setNoneNew(true);
                    }
                  }}
                  className="press inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2.5 text-sm font-semibold text-ink"
                >
                  <RotateCcw size={15} className={checking ? "animate-spin [animation-direction:reverse]" : ""} /> {checking ? "Checking" : "Check again"}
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
                <CardFace card={after} bare />
                <div className="absolute inset-0 rounded-[32px] bg-bg/55" />
              </motion.div>
            )}
            {next && (
              <motion.div key={`next-${next.id}`} className="pointer-events-none absolute inset-0" style={{ scale: nextScale, y: nextY }}>
                <CardFace card={next} bare />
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
              <CardFace card={top} onCta={openAd} onInfo={() => setDetailOpen(true)} />
              {!top.ad && (
                <>
                  {/* tint washes in from the side the card is heading to */}
                  <motion.div style={{ opacity: likeTint }} className="pointer-events-none absolute inset-0 rounded-[32px] bg-gradient-to-br from-rose/45 via-rose/10 to-transparent" />
                  <motion.div style={{ opacity: nopeTint }} className="pointer-events-none absolute inset-0 rounded-[32px] bg-gradient-to-bl from-bg/70 via-bg/25 to-transparent" />
                  <motion.div style={{ opacity: superTint }} className="pointer-events-none absolute inset-0 rounded-[32px] bg-gradient-to-t from-ember/50 via-ember/10 to-transparent" />
                  <motion.div
                    style={{ opacity: likeOp, scale: likeScale }}
                    className="pointer-events-none absolute left-6 top-9 -rotate-[14deg] rounded-xl border-[3px] border-rose bg-bg/30 px-3.5 py-1 font-display text-[2rem] font-semibold uppercase tracking-[0.08em] text-rose backdrop-blur-sm"
                  >
                    Like
                  </motion.div>
                  <motion.div
                    style={{ opacity: nopeOp, scale: nopeScale }}
                    className="pointer-events-none absolute right-6 top-9 rotate-[14deg] rounded-xl border-[3px] border-white/90 bg-bg/30 px-3.5 py-1 font-display text-[2rem] font-semibold uppercase tracking-[0.08em] text-white backdrop-blur-sm"
                  >
                    Nope
                  </motion.div>
                  <motion.div
                    style={{ opacity: superOp }}
                    className="pointer-events-none absolute inset-x-0 bottom-40 mx-auto w-max -rotate-[6deg] rounded-xl border-[3px] border-ember bg-bg/30 px-3.5 py-1 font-display text-[1.75rem] font-semibold uppercase tracking-[0.08em] text-ember backdrop-blur-sm"
                  >
                    Super like
                  </motion.div>
                </>
              )}
            </motion.div>
          </>
        )}
      </div>

      {!done && (
        <div className="mx-auto flex w-full max-w-[400px] items-center gap-2 py-4">
          <motion.button
            onClick={rewind}
            disabled={i === 0}
            whileTap={i === 0 ? undefined : { scale: 0.86, rotate: -40 }}
            transition={BTN_SPRING}
            className="grid size-12 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.06] text-ember transition-opacity disabled:opacity-30"
            aria-label="Rewind"
          >
            <RotateCcw size={19} />
          </motion.button>
          <motion.div style={{ scale: passGrow }} className="flex-1">
            <motion.button
              onClick={() => fling(top, "pass", 0, true)}
              whileTap={{ scale: 0.92 }}
              transition={BTN_SPRING}
              className="grid h-14 w-full place-items-center rounded-full border border-white/10 bg-white/10 text-white backdrop-blur"
              aria-label="Pass"
            >
              <X size={26} strokeWidth={2.4} />
            </motion.button>
          </motion.div>
          <motion.button
            onClick={() => tapLike(top, "super")}
            disabled={likePaused}
            whileTap={likePaused ? undefined : { scale: 0.86 }}
            transition={BTN_SPRING}
            className="relative grid size-14 shrink-0 place-items-center rounded-full bg-ember text-bg disabled:opacity-35"
            style={{ boxShadow: "0 12px 30px -10px rgba(255,178,122,0.6)" }}
            aria-label="Super like"
          >
            <Star size={22} fill="currentColor" />
            {burst?.kind === "super" && !reduce && <LikeBurst key={burst.k} color="var(--ember)" />}
          </motion.button>
          <motion.div style={{ scale: likeGrow }} className="flex-[1.4]">
            <motion.button
              onClick={() => tapLike(top, "like")}
              disabled={likePaused}
              whileTap={likePaused ? undefined : { scale: 0.92 }}
              transition={BTN_SPRING}
              className="relative grid h-14 w-full place-items-center rounded-full bg-gradient-to-r from-[#ff6a8b] to-rose-deep text-white disabled:opacity-35"
              style={{ boxShadow: likePaused ? undefined : "var(--shadow-rose)" }}
              aria-label={likePaused ? "Like, paused until you reply to your matches" : "Like"}
            >
              <Heart size={26} fill="currentColor" />
              {burst?.kind === "like" && !reduce && <LikeBurst key={burst.k} color="#fff" />}
            </motion.button>
          </motion.div>
        </div>
      )}

      <AnimatePresence>
        {detailOpen && top && !top.ad && (
          <ProfileSheet
            card={top}
            likePaused={likePaused}
            onClose={() => setDetailOpen(false)}
            onPass={() => { setDetailOpen(false); fling(top, "pass", 0, true); }}
            onLike={() => { setDetailOpen(false); fling(top, "like", 0, true); }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {match && (
          <motion.div
            key="match"
            role="dialog"
            aria-modal="true"
            aria-label={`It is a match with ${match.name}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
            transition={{ duration: 0.25 }}
            onClick={() => setMatch(null)}
            className="fixed inset-0 z-50 mx-auto flex max-w-[440px] flex-col items-center justify-center overflow-hidden bg-bg/92 px-8 backdrop-blur-md"
          >
            {/* rose bloom behind the pair */}
            <motion.div
              aria-hidden
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
              className="pointer-events-none absolute left-1/2 top-1/2 size-[520px] -translate-x-1/2 -translate-y-[62%] rounded-full"
              style={{ background: "radial-gradient(circle, rgba(255,71,111,0.34) 0%, rgba(255,178,122,0.10) 38%, transparent 66%)" }}
            />
            {!reduce &&
              MATCH_HEARTS.map((h, k) => (
                <motion.span
                  key={k}
                  aria-hidden
                  className="pointer-events-none absolute bottom-0 text-rose"
                  style={{ left: `${h.x}%` }}
                  initial={{ y: 40, opacity: 0, scale: h.s }}
                  animate={{ y: -900, opacity: [0, 0.7, 0.7, 0], x: [0, h.sway, -h.sway, 0], rotate: h.sway / 2 }}
                  transition={{ duration: h.d, delay: 0.5 + h.t, repeat: Infinity, ease: "linear" }}
                >
                  <Heart size={18} fill="currentColor" strokeWidth={0} />
                </motion.span>
              ))}
            <div onClick={(e) => e.stopPropagation()} className="relative flex w-full flex-col items-center text-center">
              <div className="relative h-32 w-full">
                <motion.img
                  src={match.photo}
                  alt=""
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: -170, rotate: -24 }}
                  animate={reduce ? { opacity: 1, x: -46, rotate: -8 } : { opacity: [0, 1, 1, 1], x: [-170, -14, -54, -46], rotate: [-24, -2, -11, -8] }}
                  transition={{ duration: 0.85, times: [0, 0.36, 0.62, 1], ease: [0.34, 0, 0.2, 1], delay: 0.05 }}
                  className="absolute left-1/2 top-0 -ml-14 size-28 rounded-[2rem] border-4 border-bg object-cover"
                  style={{ boxShadow: "var(--shadow-rose)" }}
                />
                {myPhoto ? (
                  <motion.img
                    src={myPhoto}
                    alt=""
                    initial={reduce ? { opacity: 0 } : { opacity: 0, x: 170, rotate: 24 }}
                    animate={reduce ? { opacity: 1, x: 46, rotate: 8 } : { opacity: [0, 1, 1, 1], x: [170, 14, 54, 46], rotate: [24, 2, 11, 8] }}
                    transition={{ duration: 0.85, times: [0, 0.36, 0.62, 1], ease: [0.34, 0, 0.2, 1], delay: 0.05 }}
                    className="absolute left-1/2 top-0 -ml-14 size-28 rounded-[2rem] border-4 border-bg object-cover"
                    style={{ boxShadow: "var(--shadow-pop)" }}
                  />
                ) : null}
                {!reduce &&
                  [0, 0.14].map((d) => (
                    <motion.span
                      key={d}
                      aria-hidden
                      className="absolute left-1/2 top-[5.25rem] -ml-6 size-12 rounded-full border-2 border-rose"
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: [0.6, 3.4], opacity: [0.9, 0] }}
                      transition={{ duration: 0.9, delay: 0.36 + d, ease: [0.16, 1, 0.3, 1] }}
                    />
                  ))}
                <motion.span
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.5 }}
                  animate={reduce ? { opacity: 1, scale: 1 } : { opacity: 1, scale: [0.5, 1.25, 1, 1, 1.12, 1, 1.08, 1] }}
                  transition={
                    reduce
                      ? { duration: 0.2 }
                      : { duration: 1.6, delay: 0.32, times: [0, 0.14, 0.26, 0.6, 0.68, 0.76, 0.84, 1], repeat: Infinity, repeatDelay: 0.6 }
                  }
                  className="absolute left-1/2 top-[5.25rem] -ml-6 grid size-12 place-items-center rounded-full border-4 border-bg bg-rose text-white"
                  style={{ boxShadow: "var(--shadow-rose)" }}
                >
                  <Heart size={20} fill="currentColor" />
                </motion.span>
              </div>

              <motion.div
                initial={{ opacity: 0, y: reduce ? 0 : 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.35 }}
                className="mt-8 flex w-full flex-col items-center"
              >
                <p className="text-[13px] font-semibold text-rose">It is a match</p>
                <h2 className="mt-2 font-display text-4xl font-light italic leading-tight text-ink">You and {match.name}</h2>
                <button
                  onClick={() => openMatchChat(match.id)}
                  className="press mt-8 w-full rounded-full bg-rose py-3.5 text-center font-semibold text-white"
                  style={{ boxShadow: "var(--shadow-rose)" }}
                >
                  Send a message
                </button>
                <button onClick={() => setMatch(null)} className="press mt-2 px-4 py-2 text-sm font-medium text-ink-soft">
                  Keep swiping
                </button>

                {ad && (
                  <button
                    onClick={() => openAd(ad)}
                    className="press mt-6 flex w-full items-center gap-2.5 rounded-2xl border border-rose/30 bg-rose-soft p-2.5 text-left"
                  >
                    <img src={ad.cover} alt="" className="size-10 shrink-0 rounded-xl object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-rose">Celebrate the match</p>
                      <p className="truncate text-[13px] font-semibold text-ink">{ad.headline}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-rose px-3 py-1.5 text-[12px] font-semibold text-white">{ad.ctaLabel}</span>
                  </button>
                )}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
