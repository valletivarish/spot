"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, MapPin, Sparkle } from "lucide-react";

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

  useEffect(() => {
    fetch("/api/meet/people")
      .then((r) => r.json())
      .then((d) => setData({ people: d.people ?? [], you: d.you ?? { neighborhood: "your area" } }))
      .catch(() => setData({ people: [], you: { neighborhood: "your area" } }));
  }, []);

  async function sayHi(targetId: string) {
    const r = await fetch("/api/chat/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ targetId, kind: "friends" }),
    });
    const d = await r.json();
    if (d.convoId) router.push(`/chat/${d.convoId}`);
  }

  if (!data) {
    return (
      <div className="grid h-[70dvh] place-items-center">
        <Loader2 className="animate-spin text-mint" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-4">
      <motion.h1
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-[20ch] font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink text-balance"
      >
        People to meet in <span className="text-mint-deep">{data.you.neighborhood}</span>
      </motion.h1>
      <p className="mt-1.5 text-sm text-ink-soft">Same neighborhood, shared interests. No swiping, just say hi.</p>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {data.people.map((p, idx) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: Math.min(idx * 0.04, 0.4), ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden rounded-3xl border border-line bg-surface"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="relative aspect-square">
              <img src={p.photo} alt={p.name} className="h-full w-full object-cover" />
              {p.sameArea && (
                <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[10px] font-bold text-white">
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
                className="press mt-2.5 w-full rounded-full bg-mint-soft py-2 text-[13px] font-bold text-mint-deep"
              >
                Say hi
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
