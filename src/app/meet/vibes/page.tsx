"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Radio } from "lucide-react";
import { SponsoredVibe } from "@/components/SponsoredVibe";

type Vibe = { id: string; title: string; topic: string; neighborhood: string; live: number };

export default function Vibes() {
  const router = useRouter();
  const [vibes, setVibes] = useState<Vibe[] | null>(null);

  useEffect(() => {
    fetch("/api/meet/vibes")
      .then((r) => r.json())
      .then((d) => setVibes(d.vibes ?? []))
      .catch(() => setVibes([]));
  }, []);

  if (!vibes) {
    return (
      <div className="grid h-[70dvh] place-items-center">
        <Loader2 className="animate-spin text-mint" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-4">
      <h1 className="font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink">Live vibes</h1>
      <p className="mt-1.5 text-sm text-ink-soft">Drop into a room and talk to your neighborhood right now.</p>
      <div className="mt-4" />
      <SponsoredVibe />

      <div className="mt-5 space-y-3">
        {vibes.map((v, idx) => (
          <motion.button
            key={v.id}
            onClick={() => router.push(`/vibe/${v.id}`)}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.4), ease: [0.16, 1, 0.3, 1] }}
            className="press flex w-full items-center gap-3 rounded-3xl border border-line bg-surface p-4 text-left"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
              <Radio size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-display text-base font-semibold text-ink">{v.title}</h3>
              <p className="truncate text-[13px] text-ink-soft">{v.topic}</p>
              <p className="mt-0.5 text-[11px] text-ink-faint">{v.neighborhood}</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-mint-soft px-2.5 py-1 text-[11px] font-bold text-mint-deep">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-mint-deep opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-mint-deep" />
              </span>
              <span className="tnum">{v.live}</span>
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
