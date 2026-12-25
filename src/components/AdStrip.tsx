"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { adLabel, openAd } from "./AdMeta";
import type { FeedAd } from "./SponsoredCard";

let arrived = false;
const CLOSED = "spot_strip_closed"; // closed for this visit (the tab's session)

// Slim bar that rides just above the tab bar: an "Ad" tag, the business's round logo
// and one line. It slides up once when ads arrive, then the line changes every few
// seconds with a soft roll, so it never jumps or grows.
export function AdStrip() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [ads, setAds] = useState<FeedAd[]>([]);
  const [i, setI] = useState(0);
  const [closed, setClosed] = useState(() => typeof sessionStorage !== "undefined" && sessionStorage.getItem(CLOSED) === "1");

  useEffect(() => {
    if (closed) return;
    fetch("/api/ads/feed?limit=4").then((r) => r.json()).then((d) => setAds(d.ads ?? [])).catch(() => {});
  }, [closed]);
  useEffect(() => {
    if (ads.length <= 1) return;
    const t = setInterval(() => setI((x) => (x + 1) % ads.length), 5000);
    return () => clearInterval(t);
  }, [ads.length]);

  if (closed || !ads.length) return null;
  const ad = ads[i % ads.length];

  const go = () => openAd(ad, router.push);

  const roll = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 14, filter: "blur(4px)" },
        animate: { opacity: 1, y: 0, filter: "blur(0px)" },
        exit: { opacity: 0, y: -14, filter: "blur(4px)" },
      };

  return (
    <div className="relative">
    <motion.button
      onClick={go}
      // rises in once per visit; later tab switches keep it still
      initial={reduce || arrived ? false : { opacity: 0, y: 24, scale: 0.96 }}
      onAnimationComplete={() => (arrived = true)}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 360, damping: 30, delay: 0.35 }}
      whileTap={{ scale: 0.97 }}
      aria-label={`${adLabel(ad)}: ${ad.headline}, ${ad.business.name}`}
      className="flex w-full items-center gap-2.5 overflow-hidden rounded-full border border-line bg-bg-2/95 py-1.5 pl-1.5 pr-11 text-left backdrop-blur-xl"
      style={{ boxShadow: "var(--shadow-pop)" }}
    >
      <span className="relative size-8 shrink-0 overflow-hidden rounded-full bg-surface">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.img
            key={ad.id}
            src={ad.cover}
            alt=""
            className="absolute inset-0 size-full object-cover"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.3, rotate: -20 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.7, rotate: 20 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          />
        </AnimatePresence>
      </span>
      <span className="relative h-5 min-w-0 flex-1">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={ad.id}
            {...roll}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 truncate text-[13px] font-semibold leading-5 text-ink"
          >
            {ad.headline}
            <span className="font-medium text-ink-faint"> · {ad.business.name}</span>
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="shrink-0 rounded-full bg-mint-soft px-1.5 py-0.5 text-[10px] font-semibold text-mint-deep">Ad</span>
      <ArrowUpRight size={15} className="shrink-0 text-mint-deep" />
    </motion.button>
    <button
      aria-label="Close ads for now"
      onClick={() => {
        sessionStorage.setItem(CLOSED, "1");
        setClosed(true);
      }}
      className="press absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-faint"
    >
      <X size={14} />
    </button>
    </div>
  );
}
