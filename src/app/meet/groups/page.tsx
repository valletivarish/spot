"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, MapPin, UsersRound, Check } from "lucide-react";
import { TopAd } from "@/components/TopAd";

type Group = {
  id: string;
  name: string;
  category: string;
  neighborhood: string;
  description: string;
  memberCount: number;
  joined: boolean;
  womenOnly: boolean;
};

export default function Groups() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[] | null>(null);

  async function joinToggle(g: Group) {
    const next = !g.joined;
    setGroups((cur) => cur?.map((x) => (x.id === g.id ? { ...x, joined: next, memberCount: x.memberCount + (next ? 1 : -1) } : x)) ?? cur);
    await fetch(`/api/meet/groups/${g.id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: next ? "join" : "leave" }),
    }).catch(() => {});
  }

  useEffect(() => {
    fetch("/api/meet/groups")
      .then((r) => r.json())
      .then((d) => setGroups(d.groups ?? []))
      .catch(() => setGroups([]));
  }, []);

  if (!groups) {
    return (
      <div className="grid h-[70dvh] place-items-center">
        <Loader2 className="animate-spin text-mint" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-4">
      <h1 className="font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink">Groups near you</h1>
      <p className="mt-1.5 text-sm text-ink-soft">Recurring crews that meet every week. Find your regulars.</p>
      <div className="mt-4" />
      <TopAd />

      <div className="mt-5 space-y-3">
        {groups.map((g, idx) => (
          <motion.div
            key={g.id}
            onClick={() => router.push(`/meet/groups/${g.id}`)}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.4), ease: [0.16, 1, 0.3, 1] }}
            className="press cursor-pointer rounded-3xl border border-line bg-surface p-4"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-start gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
                <UsersRound size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-soft">{g.category}</span>
                  {g.womenOnly && <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[10px] font-semibold text-rose">Women only</span>}
                </div>
                <h3 className="mt-1.5 font-display text-base font-semibold leading-tight text-ink">{g.name}</h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-soft">
                  <MapPin size={12} className="text-mint-deep" /> {g.neighborhood}
                  <span className="text-ink-faint">{`· ${g.memberCount} members`}</span>
                </p>
              </div>
            </div>
            <p className="mt-2.5 line-clamp-2 text-[13px] leading-snug text-ink-soft">{g.description}</p>
            <button
              onClick={(e) => {
                e.stopPropagation();
                joinToggle(g);
              }}
              className={`press mt-3 w-full rounded-full py-2.5 text-[13px] font-bold ${
                g.joined ? "bg-surface-2 text-ink-soft" : "bg-mint text-white"
              }`}
            >
              {g.joined ? (
                <span className="flex items-center justify-center gap-1.5">
                  <Check size={14} /> Joined
                </span>
              ) : (
                "Join group"
              )}
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
