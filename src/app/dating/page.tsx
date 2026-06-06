"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, useMotionValue, useTransform, animate, AnimatePresence, type PanInfo } from "framer-motion";
import { Heart, X, BadgeCheck, MapPin, RotateCcw, Loader2, Sparkles, ChevronUp, Star } from "lucide-react";
import type { FeedAd } from "@/components/SponsoredCard";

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
  ad?: FeedAd;
};

// A full Hinge-style profile: gallery + bio + prompts derived from real data.
function ProfileSheet({ card, onClose, onPass, onLike }: { card: Card; onClose: () => void; onPass: () => void; onLike: () => void }) {
  const photos = [card.photo, `https://picsum.photos/seed/${encodeURIComponent(card.id)}-a/640/800`, `https://picsum.photos/seed/${encodeURIComponent(card.id)}-b/640/800`];
  const prompts: { q: string; a: string }[] = [];
  if (card.bio) prompts.push({ q: "About me", a: card.bio });
  if (card.interests.length) prompts.push({ q: "We will get along if you are into", a: card.interests.join(", ") });
  prompts.push({ q: "You will find me around", a: card.neighborhood });
  return (
    <motion.div
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", stiffness: 320, damping: 34 }}
      className="fixed inset-0 z-50 mx-auto max-w-[440px] overflow-y-auto bg-bg"
    >
      <header className="sticky top-0 z-10 flex items-center gap-3 bg-bg/85 px-4 py-3 backdrop-blur-xl pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button onClick={onClose} className="press grid size-9 place-items-center rounded-full bg-surface text-ink-soft">
          <ChevronUp size={20} className="rotate-180" />
        </button>
        <p className="font-display text-lg font-semibold text-ink">{card.name}</p>
      </header>

      <div className="space-y-3 px-4 pb-32 pt-1">
        <div className="relative overflow-hidden rounded-[var(--radius-card)]">
          <img src={photos[0]} alt={card.name} className="aspect-[4/5] w-full object-cover" />
          <div className="photo-scrim absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 flex items-end gap-2 p-5">
            <h2 className="font-display text-3xl font-normal leading-none text-white">{card.name}</h2>
            <span className="tnum pb-0.5 text-2xl font-light text-white/90">{card.age}</span>
            {card.verified && <BadgeCheck size={20} className="mb-1 text-rose" fill="currentColor" />}
          </div>
        </div>
        <p className="flex items-center gap-1.5 px-1 text-sm text-ink-soft">
          <MapPin size={15} className="text-rose" /> {card.neighborhood}
          {card.distanceKm != null && <span className="tnum text-ink-faint">{` · ${card.distanceKm} km away`}</span>}
        </p>

        {prompts.map((p, idx) => (
          <div key={p.q} className="rounded-3xl border border-line bg-surface p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-faint">{p.q}</p>
            <p className="mt-1.5 text-[17px] leading-snug text-ink">{p.a}</p>
            {idx === 0 && photos[1] && <img src={photos[1]} alt="" className="mt-3 aspect-[4/5] w-full rounded-2xl object-cover" />}
          </div>
        ))}

        {card.interests.length > 0 && (
          <div className="rounded-3xl border border-line bg-surface p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-faint">Into</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {card.interests.map((t) => (
                <span key={t} className="rounded-full bg-rose-soft px-3 py-1.5 text-[13px] font-semibold text-rose">{t}</span>
              ))}
            </div>
          </div>
        )}

        <img src={photos[2]} alt="" className="aspect-[4/5] w-full rounded-[var(--radius-card)] object-cover" />
      </div>

      <div className="fixed inset-x-0 bottom-0 mx-auto flex max-w-[440px] items-center justify-center gap-6 bg-gradient-to-t from-bg via-bg/90 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
        <button onClick={onPass} className="press grid size-[58px] place-items-center rounded-full border border-line-strong bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-pop)" }} aria-label="Pass">
          <X size={26} strokeWidth={2.5} />
        </button>
        <button onClick={onLike} className="press grid size-[72px] place-items-center rounded-full bg-rose text-white" style={{ boxShadow: "var(--shadow-rose)" }} aria-label="Like">
          <Heart size={32} fill="currentColor" />
        </button>
      </div>
    </motion.div>
  );
}

function CardFace({ card, dim = false, onCta, onInfo }: { card: Card; dim?: boolean; onCta?: (ad: FeedAd) => void; onInfo?: (card: Card) => void }) {
  if (card.ad) {
    const ad = card.ad;
    return (
      <div className="absolute inset-0 overflow-hidden rounded-[var(--radius-card)] bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
        <img src={ad.cover} alt="" className="h-full w-full object-cover" draggable={false} />
        <div className="photo-scrim absolute inset-0" />
        {dim && <div className="absolute inset-0 bg-bg/40" />}
        <span className="absolute left-5 top-5 rounded-full bg-bg/65 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white backdrop-blur">Sponsored</span>
        <div className="absolute inset-x-0 bottom-0 p-5">
          <p className="text-[12px] font-bold text-white/80">{ad.business.name}</p>
          <h2 className="mt-1 font-display text-[1.9rem] font-normal leading-tight text-white">{ad.headline}</h2>
          {ad.body && <p className="mt-1.5 max-w-[34ch] text-[14px] leading-snug text-white/80">{ad.body}</p>}
          {onCta && (
            <button
              onClick={(e) => { e.stopPropagation(); onCta(ad); }}
              className="press mt-4 w-full rounded-full bg-white py-3 text-center text-[15px] font-bold text-bg"
            >
              {ad.ctaLabel}
            </button>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[var(--radius-card)] bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
      <img src={card.photo} alt={card.name} className="h-full w-full object-cover" draggable={false} />
      <div className="photo-scrim absolute inset-0" />
      {dim && <div className="absolute inset-0 bg-bg/40" />}
      {card.isNew && (
        <span className="absolute left-5 top-5 rounded-full bg-rose px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white">New here</span>
      )}
      {onInfo && (
        <button
          onClick={(e) => { e.stopPropagation(); onInfo(card); }}
          className="press absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-bg/45 text-white backdrop-blur"
          aria-label="View profile"
        >
          <ChevronUp size={18} />
        </button>
      )}
      <div className="absolute inset-x-0 bottom-0 p-5">
        <div className="flex items-end gap-2">
          <h2 className="font-display text-[2rem] font-normal leading-none text-white">{card.name}</h2>
          <span className="tnum pb-0.5 text-2xl font-light text-white/90">{card.age}</span>
          {card.verified && <BadgeCheck size={20} className="mb-1 text-rose" fill="currentColor" />}
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-white/85">
          <MapPin size={14} className="text-rose" />
          {card.neighborhood}
          {card.distanceKm != null && <span className="tnum text-white/60">{` · ${card.distanceKm} km away`}</span>}
        </p>
        {card.bio && <p className="mt-2 line-clamp-2 max-w-[34ch] text-[13.5px] leading-snug text-white/75">{card.bio}</p>}
        {card.interests.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {card.interests.map((t) => (
              <span key={t} className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DatingDiscover() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [i, setI] = useState(0);
  const [match, setMatch] = useState<{ id: string; name: string; photo: string } | null>(null);
  const [myPhoto, setMyPhoto] = useState("");
  const [ad, setAd] = useState<FeedAd | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [likedMe, setLikedMe] = useState(0);
  const router = useRouter();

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
  const rotate = useTransform(x, [-240, 240], [-16, 16]);
  const likeOp = useTransform(x, [25, 120], [0, 1]);
  const nopeOp = useTransform(x, [-120, -25], [1, 0]);
  const likeScale = useTransform(x, [20, 120], [0.6, 1]);
  const nopeScale = useTransform(x, [-120, -20], [1, 0.6]);
  const nextScale = useTransform(x, [-170, 0, 170], [1, 0.94, 1]);
  const nextOpacity = useTransform(x, [-170, 0, 170], [1, 0.55, 1]);

  useEffect(() => {
    fetch("/api/dating/discover")
      .then((r) => r.json())
      .then((d) => setCards(d.cards ?? []))
      .catch(() => setCards([]));
    fetch("/api/me/profile")
      .then((r) => r.json())
      .then((d) => setMyPhoto(d.photo ?? ""))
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
        if (data.matched && data.match) setMatch({ id: data.match.id, name: data.match.name, photo: data.match.photo });
      } catch {}
    },
    []
  );

  const fling = useCallback(
    (card: Card, action: "like" | "pass") => {
      const dir = action === "like" ? 1 : -1;
      // throw the card fully off-screen, then swap in the next one
      const controls = animate(x, dir * 1000, { duration: 0.45, ease: [0.22, 0.7, 0.3, 1] });
      window.setTimeout(() => {
        controls.stop();
        x.set(0);
        setI((v) => v + 1);
        commit(card, action);
      }, 360);
    },
    [x, commit]
  );

  // Super like: a distinct animation - the card launches straight up.
  const superFling = useCallback(
    (card: Card) => {
      const c1 = animate(y, -1100, { duration: 0.5, ease: [0.3, 0.7, 0.3, 1] });
      const c2 = animate(x, 0, { duration: 0.1 });
      window.setTimeout(() => {
        c1.stop();
        c2.stop();
        y.set(0);
        setI((v) => v + 1);
        commit(card, "like");
      }, 420);
    },
    [x, y, commit]
  );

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

  function onDragEnd(_e: unknown, info: PanInfo) {
    const top = deck?.[i];
    if (!top) return;
    if (info.offset.x > 120 || info.velocity.x > 700) fling(top, "like");
    else if (info.offset.x < -120 || info.velocity.x < -700) fling(top, "pass");
    else animate(x, 0, { type: "spring", stiffness: 320, damping: 32 });
  }

  if (deck === null) {
    return (
      <div className="grid h-[80dvh] place-items-center">
        <Loader2 className="animate-spin text-rose" />
      </div>
    );
  }

  const top = deck[i];
  const next = deck[i + 1];
  const after = deck[i + 2];
  const done = !top;

  return (
    <div className="flex flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-full bg-rose text-white">
            <Heart size={13} fill="currentColor" />
          </span>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Discover</h1>
        </div>
        {likedMe > 0 ? (
          <button onClick={() => router.push("/dating/matches")} className="press flex items-center gap-1.5 rounded-full bg-rose-soft px-3 py-1.5 text-[12px] font-bold text-rose">
            <Heart size={12} fill="currentColor" /> {likedMe} like{likedMe === 1 ? "" : "s"} you
          </button>
        ) : (
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-ink-faint">people near you</span>
        )}
      </header>

      <div className="relative mx-auto h-[calc(100dvh-16rem)] max-h-[600px] w-full max-w-[400px]">
        {done ? (
          <div className="absolute inset-0 grid place-items-center rounded-[var(--radius-card)] border border-line bg-surface text-center">
            <div className="px-8">
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-rose-soft text-rose">
                <Sparkles size={26} />
              </span>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink">That is everyone for now</h2>
              <p className="mt-1.5 text-sm text-ink-soft">New people join every day. Check back this evening.</p>
              <button
                onClick={() => {
                  setI(0);
                  setCards(null);
                  fetch("/api/dating/discover").then((r) => r.json()).then((d) => setCards(d.cards ?? []));
                }}
                className="press mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-bg"
              >
                <RotateCcw size={15} /> Refresh
              </button>
            </div>
          </div>
        ) : (
          <>
            {after && (
              <div className="absolute inset-0 scale-[0.9] translate-y-3">
                <CardFace card={after} dim />
              </div>
            )}
            {next && (
              <motion.div className="absolute inset-0 translate-y-1.5" style={{ scale: nextScale, opacity: nextOpacity }}>
                <CardFace card={next} dim />
              </motion.div>
            )}
            <motion.div
              key={top.id}
              className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
              style={{ x, y, rotate }}
              drag="x"
              dragSnapToOrigin
              dragElastic={0.55}
              onDragEnd={onDragEnd}
              initial={{ scale: 0.96, y: 8, opacity: 0.5 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              <CardFace card={top} onCta={openAd} onInfo={() => setDetailOpen(true)} />
              {!top.ad && (
                <>
                  <motion.div style={{ opacity: likeOp }} className="pointer-events-none absolute inset-0 rounded-[var(--radius-card)] bg-mint/25" />
                  <motion.div style={{ opacity: nopeOp }} className="pointer-events-none absolute inset-0 rounded-[var(--radius-card)] bg-rose/30" />
                  <motion.div
                    style={{ opacity: likeOp, scale: likeScale }}
                    className="pointer-events-none absolute left-6 top-8 -rotate-[18deg] rounded-2xl border-4 border-mint px-4 py-1.5 text-3xl font-black uppercase tracking-wider text-mint"
                  >
                    Like
                  </motion.div>
                  <motion.div
                    style={{ opacity: nopeOp, scale: nopeScale }}
                    className="pointer-events-none absolute right-6 top-8 rotate-[18deg] rounded-2xl border-4 border-rose px-4 py-1.5 text-3xl font-black uppercase tracking-wider text-rose"
                  >
                    Nope
                  </motion.div>
                </>
              )}
            </motion.div>
          </>
        )}
      </div>

      {!done && (
        <div className="flex items-center justify-center gap-5 py-5">
          <motion.button
            onClick={() => {
              if (i > 0) {
                x.set(0);
                setI((v) => v - 1);
              }
            }}
            disabled={i === 0}
            whileTap={{ scale: 0.82 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className="grid size-[46px] place-items-center rounded-full border border-line-strong bg-surface text-ember disabled:opacity-30"
            style={{ boxShadow: "var(--shadow-pop)" }}
            aria-label="Rewind"
          >
            <RotateCcw size={20} />
          </motion.button>
          <motion.button
            onClick={() => fling(top, "pass")}
            whileTap={{ scale: 0.82 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className="grid size-[58px] place-items-center rounded-full border border-line-strong bg-surface text-ink-soft"
            style={{ boxShadow: "var(--shadow-pop)" }}
            aria-label="Pass"
          >
            <X size={26} strokeWidth={2.5} />
          </motion.button>
          <motion.button
            onClick={() => fling(top, "like")}
            whileTap={{ scale: 0.82 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className="grid size-[72px] place-items-center rounded-full bg-rose text-white"
            style={{ boxShadow: "var(--shadow-rose)" }}
            aria-label="Like"
          >
            <Heart size={32} fill="currentColor" />
          </motion.button>
          <motion.button
            onClick={() => superFling(top)}
            whileTap={{ scale: 0.82 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
            className="grid size-[46px] place-items-center rounded-full border border-line-strong bg-surface text-ember"
            style={{ boxShadow: "var(--shadow-pop)" }}
            aria-label="Super like"
          >
            <Star size={20} fill="currentColor" />
          </motion.button>
        </div>
      )}

      <AnimatePresence>
        {detailOpen && top && !top.ad && (
          <ProfileSheet
            card={top}
            onClose={() => setDetailOpen(false)}
            onPass={() => { setDetailOpen(false); fling(top, "pass"); }}
            onLike={() => { setDetailOpen(false); fling(top, "like"); }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {match && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 mx-auto flex max-w-[440px] flex-col items-center justify-center bg-bg/92 px-8 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
              className="flex flex-col items-center text-center"
            >
              <p className="text-[12px] font-bold uppercase tracking-[0.3em] text-rose">It is a match</p>
              <h2 className="mt-2 font-display text-4xl font-light italic text-ink">You and {match.name}</h2>
              <div className="relative mt-7 h-28">
                <img src={match.photo} alt="" className="absolute -left-12 size-24 rounded-full border-4 border-bg object-cover" />
                <img src={myPhoto} alt="" className="absolute -right-12 size-24 rounded-full border-4 border-bg object-cover" />
                <span className="absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-rose text-white" style={{ boxShadow: "var(--shadow-rose)" }}>
                  <Heart size={22} fill="currentColor" />
                </span>
              </div>
              <button
                onClick={() => openMatchChat(match.id)}
                className="press mt-9 w-full rounded-full bg-rose py-3.5 text-center font-semibold text-white"
                style={{ boxShadow: "var(--shadow-rose)" }}
              >
                Send a message
              </button>
              <button onClick={() => setMatch(null)} className="mt-3 text-sm font-medium text-ink-soft">
                Keep swiping
              </button>

              {ad && (
                <button
                  onClick={async () => {
                    let href = ad.ctaHref || "/";
                    try {
                      const r = await fetch(`/api/ads/${ad.id}/click`, { method: "POST" });
                      const d = await r.json();
                      href = d.ctaHref || href;
                    } catch {}
                    if (/^https?:\/\//.test(href)) window.open(href, "_blank");
                    else router.push(href);
                  }}
                  className="press mt-7 flex w-full items-center gap-2.5 rounded-2xl border border-rose/30 bg-rose-soft p-2.5 text-left"
                >
                  <img src={ad.cover} alt="" className="size-10 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-rose">Celebrate the match</p>
                    <p className="truncate text-[13px] font-semibold text-ink">{ad.headline}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-rose px-3 py-1.5 text-[12px] font-bold text-white">{ad.ctaLabel}</span>
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
