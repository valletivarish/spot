"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, MapPin, Users, ArrowLeftRight, Sparkle } from "lucide-react";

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

export default function Meet() {
  const router = useRouter();
  const [data, setData] = useState<{ people: Person[]; you: { neighborhood: string } } | null>(null);

  useEffect(() => {
    fetch("/api/meet/people")
      .then((r) => r.json())
      .then((d) => setData({ people: d.people ?? [], you: d.you ?? { neighborhood: "your area" } }))
      .catch(() => setData({ people: [], you: { neighborhood: "your area" } }));
  }, []);

  async function toDating() {
    try {
      await fetch("/api/me/mode", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "dating" }),
      });
    } catch {}
    router.push("/dating");
  }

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
      <div className="grid h-[80dvh] place-items-center">
        <Loader2 className="animate-spin text-mint" />
      </div>
    );
  }

  return (
    <main className="relative z-10 min-h-dvh px-4 pb-24 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-full bg-mint text-bg">
            <Users size={14} strokeWidth={2.5} />
          </span>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Friends</h1>
        </div>
        <button
          onClick={toDating}
          className="flex items-center gap-1.5 rounded-full border border-rose/40 bg-rose-soft px-3 py-1.5 text-xs font-semibold text-rose"
        >
          <ArrowLeftRight size={13} /> Dating
        </button>
      </header>

      <motion.h2
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="mt-4 max-w-[20ch] font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink text-balance"
      >
        People to meet in <span className="text-mint">{data.you.neighborhood}</span>
      </motion.h2>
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
                <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[10px] font-bold text-bg">
                  <MapPin size={10} strokeWidth={3} /> Your area
                </span>
              )}
            </div>
            <div className="p-3">
              <p className="font-display text-base font-medium leading-none text-ink">
                {p.name} <span className="tnum text-sm font-light text-ink-soft">{p.age}</span>
              </p>
              {p.shared.length > 0 ? (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] text-mint">
                  <Sparkle size={11} fill="currentColor" />
                  {p.shared.slice(0, 2).join(", ")}
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-ink-faint">{p.neighborhood}</p>
              )}
              <button
                onClick={() => sayHi(p.id)}
                className="press mt-2.5 w-full rounded-full bg-mint-soft py-2 text-[13px] font-semibold text-mint"
              >
                Say hi
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </main>
  );
}
