"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import { EveningTicket } from "@/components/Evening";
import { useDialog } from "@/components/useDialog";
import type { Evening } from "@/lib/evenings";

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

export type MatchInfo = { id: string; name: string; photo: string; evening?: Evening; /** you both said yes to this same one */ both?: boolean };

/** "It's a match": the two photos swing in together. Used by the deck and by liking back in Matches. */
export function MatchOverlay({ match, myPhoto, onClose, onChat, dismissLabel = "Later" }: { match: MatchInfo; myPhoto: string; onClose: () => void; onChat: (plan?: boolean) => void; dismissLabel?: string }) {
  const reduce = useReducedMotion();
  const box = useDialog(onClose);

  return (
    <motion.div
      key="match"
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label={`It's a match with ${match.name}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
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
          <p className="text-[13px] font-semibold text-rose">It&apos;s a match</p>
          <h2 className="mt-2 font-display text-4xl font-light italic leading-tight text-ink">You and {match.name.split(" ")[0]}</h2>
          {match.evening && (
            <>
              <p className="mt-2 text-[15px] text-ink-soft">{match.both ? "You both said yes to this" : "An evening to start with"}</p>
              <div className="mt-4 w-full overflow-hidden rounded-[24px] text-left">
                <EveningTicket evening={match.evening} tight className="px-5 pb-5 pt-2" />
              </div>
            </>
          )}
          <button
            onClick={() => onChat(!!match.evening?.at)}
            className="press mt-6 w-full rounded-full bg-rose py-3.5 text-center font-semibold text-white"
            style={{ boxShadow: "var(--shadow-rose)" }}
          >
            {match.evening?.at ? `Ask ${match.name.split(" ")[0]} for this evening` : "Send a message"}
          </button>
          {match.evening?.at && (
            <button onClick={() => onChat()} className="press mt-2 w-full rounded-full border border-line-strong py-3 text-[15px] font-semibold text-ink">
              Say hello first
            </button>
          )}
          <button onClick={onClose} className="press mt-2 px-4 py-2 text-sm font-medium text-ink-soft">
            {dismissLabel}
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
}
