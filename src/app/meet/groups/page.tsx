"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MapPin, UsersRound, Check, Trophy, Footprints, Bike, Mountain, Dumbbell, Coffee, BookOpen, Gamepad2, Music } from "lucide-react";
import { TopAd } from "@/components/TopAd";
import { portraitFor } from "@/lib/photos";
import { Skeleton, ListSkeleton } from "@/components/Skeleton";

const EASE = [0.23, 1, 0.32, 1] as const;

// Number that rolls to its new value instead of snapping.
function Tick({ n }: { n: number }) {
  const reduce = useReducedMotion();
  return (
    <span className="relative inline-flex overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={n}
          className="tnum"
          initial={{ y: reduce ? 0 : "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: reduce ? 0 : "-100%", opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
        >
          {n}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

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
  const [myPhoto, setMyPhoto] = useState("");
  const reduce = useReducedMotion();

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
    fetch("/api/me/profile")
      .then((r) => r.json())
      .then((d) => d?.photo && setMyPhoto(d.photo))
      .catch(() => {});
  }, []);

  if (!groups) {
    return (
      <div className="pt-4">
        <div className="space-y-2.5 px-4">
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="mt-4 h-44 w-full rounded-3xl" />
        </div>
        <ListSkeleton count={3} />
      </div>
    );
  }

  return (
    <div className="px-4 pt-4">
      <h1 className="font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink">Groups near you</h1>
      <p className="mt-1.5 text-sm text-ink-soft">Recurring crews that meet every week. Find your regulars.</p>
      <div className="mt-4" />
      <TopAd />

      <div className="stagger mt-5 space-y-3">
        {groups.map((g) => (
          <div
            key={g.id}
            onClick={() => router.push(`/meet/groups/${g.id}`)}
            className="press lift cursor-pointer rounded-3xl border border-line bg-surface p-4"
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
                <AnimatePresence initial={false}>
                  {g.joined && myPhoto && (
                    <motion.img
                      key="me"
                      src={myPhoto}
                      alt="You"
                      initial={{ opacity: 0, x: reduce ? 0 : -10, scale: reduce ? 1 : 0.85 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: reduce ? 0 : -8, scale: reduce ? 1 : 0.9 }}
                      transition={{ duration: 0.28, ease: EASE }}
                      className="relative z-10 size-6 rounded-full border-2 border-surface object-cover ring-2 ring-mint"
                    />
                  )}
                </AnimatePresence>
                {Array.from({ length: Math.min(g.joined && myPhoto ? 3 : 4, g.memberCount) }, (_, k) => (
                  <img key={k} src={portraitFor(`${g.id}-m${k}`)} alt="" className="size-6 rounded-full border-2 border-surface object-cover" />
                ))}
              </div>
              <span className="text-[12px] text-ink-soft">
                <span className="font-semibold text-ink"><Tick n={g.memberCount} /></span> members
              </span>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                joinToggle(g);
              }}
              aria-pressed={g.joined}
              className={`press mt-3 grid h-10 w-full place-items-center overflow-hidden rounded-full text-[13px] font-semibold transition-colors duration-200 ${
                g.joined ? "bg-mint-soft text-mint-deep" : "bg-mint text-white"
              }`}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={g.joined ? "joined" : "join"}
                  initial={{ opacity: 0, y: reduce ? 0 : 8, filter: "blur(2px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: reduce ? 0 : -8, filter: "blur(2px)" }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="flex items-center justify-center gap-1.5"
                >
                  {g.joined ? (
                    <>
                      <Check size={14} strokeWidth={3} className={reduce ? "" : "pop-in"} /> Joined
                    </>
                  ) : (
                    "Join group"
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
