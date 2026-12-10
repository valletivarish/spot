"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, MapPin, Sparkle } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";

type Person = {
  id: string;
  name: string;
  age: number;
  neighborhood: string;
  sameArea: boolean;
  shared: string[];
  sharedCount: number;
  photo: string;
};

export default function MeetPeople() {
  const router = useRouter();
  const [data, setData] = useState<{ people: Person[]; you: { neighborhood: string } } | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/meet/people")
      .then((r) => r.json())
      .then((d) => setData({ people: d.people ?? [], you: d.you ?? { neighborhood: "your area" } }))
      .catch(() => setData({ people: [], you: { neighborhood: "your area" } }));
  }, []);

  async function sayHi(targetId: string) {
    setOpening(targetId);
    try {
      const r = await fetch("/api/chat/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetId, kind: "friends" }),
      });
      const d = await r.json();
      if (d.convoId) return router.push(`/chat/${d.convoId}`);
    } catch {}
    setOpening(null);
  }

  if (!data) {
    return (
      <div role="status" aria-label="Loading" className="px-4 pt-4">
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="mt-2 h-9 w-1/2" />
        <Skeleton className="mt-3 h-4 w-full" />
        <div className="mt-5 grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-3xl border border-line bg-surface" style={{ boxShadow: "var(--shadow-card)" }}>
              <Skeleton className="aspect-square w-full rounded-none" />
              <div className="space-y-2 p-3">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="mt-1 h-8 w-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4">
      <motion.h1
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
        className="max-w-[20ch] font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink text-balance"
      >
        People to meet in <span className="text-mint-deep">{data.you.neighborhood}</span>
      </motion.h1>
      <p className="mt-1.5 text-sm text-ink-soft">Same neighborhood, shared interests. No swiping, just say hi.</p>

      <div className="stagger mt-5 grid grid-cols-2 gap-3">
        {data.people.map((p) => (
          <div
            key={p.id}
            className="lift overflow-hidden rounded-3xl border border-line bg-surface"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="relative aspect-square overflow-hidden bg-surface-2">
              <img src={p.photo} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
              {p.sameArea && (
                <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[10px] font-semibold text-white">
                  <MapPin size={10} strokeWidth={3} /> Your area
                </span>
              )}
            </div>
            <div className="p-3">
              <p className="font-display text-base font-medium leading-none text-ink">
                {p.name} <span className="tnum text-sm font-light text-ink-soft">{p.age}</span>
              </p>
              {p.shared.length > 0 ? (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] text-mint-deep">
                  <Sparkle size={11} fill="currentColor" />
                  {p.shared.slice(0, 2).join(", ")}
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-ink-faint">{p.neighborhood}</p>
              )}
              <button
                onClick={() => sayHi(p.id)}
                disabled={opening !== null}
                className="press mt-2.5 flex h-9 w-full items-center justify-center rounded-full bg-mint-soft text-[13px] font-semibold text-mint-deep transition-colors duration-150 hover:bg-mint hover:text-white disabled:opacity-70"
              >
                {opening === p.id ? <Loader2 size={15} className="animate-spin" /> : "Say hi"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
