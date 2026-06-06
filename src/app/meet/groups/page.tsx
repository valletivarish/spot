"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, MapPin, UsersRound, Check, Trophy, Footprints, Bike, Mountain, Dumbbell, Coffee, BookOpen, Gamepad2, Music } from "lucide-react";
import { TopAd } from "@/components/TopAd";
import { portraitFor } from "@/lib/photos";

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

function catIcon(cat: string) {
  const s = cat.toLowerCase();
  if (/crick|badmin|tennis|squash|footb|soccer|turf|sport|play/.test(s)) return Trophy;
  if (/run|jog|marathon/.test(s)) return Footprints;
  if (/cycl|bike|ride/.test(s)) return Bike;
  if (/trek|hik|trail|outdoor/.test(s)) return Mountain;
  if (/gym|fitness|yoga|lift/.test(s)) return Dumbbell;
  if (/coffee|cafe|food|brunch/.test(s)) return Coffee;
  if (/study|book|exam|read/.test(s)) return BookOpen;
  if (/game|gaming|board|chess/.test(s)) return Gamepad2;
  if (/music|jam|band/.test(s)) return Music;
  return UsersRound;
}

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
              {(() => {
                const Icon = catIcon(g.category);
                return (
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
                    <Icon size={22} />
                  </span>
                );
              })()}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-soft">{g.category}</span>
                  {g.womenOnly && <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[10px] font-semibold text-rose">Women only</span>}
                </div>
                <h3 className="mt-1.5 font-display text-base font-semibold leading-tight text-ink">{g.name}</h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-soft">
                  <MapPin size={12} className="text-mint-deep" /> {g.neighborhood}
                </p>
              </div>
            </div>
            <p className="mt-2.5 line-clamp-2 text-[13px] leading-snug text-ink-soft">{g.description}</p>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex -space-x-2">
                {Array.from({ length: Math.min(4, g.memberCount) }, (_, k) => (
                  <img key={k} src={portraitFor(`${g.id}-m${k}`)} alt="" className="size-6 rounded-full border-2 border-surface object-cover" />
                ))}
              </div>
              <span className="text-[12px] text-ink-soft">
                <span className="tnum font-bold text-ink">{g.memberCount}</span> members
              </span>
            </div>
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
