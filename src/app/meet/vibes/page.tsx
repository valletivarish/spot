"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mountain, Coffee, Trophy, Sparkles, Gamepad2, Dumbbell, BookOpen, Bike, Footprints, Music, Users, ChevronRight } from "lucide-react";
import { SponsoredVibe } from "@/components/SponsoredVibe";
import { portraitFor } from "@/lib/photos";
import { Skeleton, ListSkeleton } from "@/components/Skeleton";

type Vibe = { id: string; title: string; topic: string; neighborhood: string; live: number };

// Vary the room glyph by topic so the list reads as distinct rooms, not a wall of clones.
function topicIcon(v: Vibe) {
  const s = `${v.title} ${v.topic}`.toLowerCase();
  if (/crick|sport|footb|turf|match|tennis|badmin/.test(s)) return Trophy;
  if (/trek|hik|trail|outdoor|nature|camp/.test(s)) return Mountain;
  if (/run|jog|marathon/.test(s)) return Footprints;
  if (/cycl|bike|ride/.test(s)) return Bike;
  if (/coffee|cafe|brunch|food|eat|dinner|chai/.test(s)) return Coffee;
  if (/new|moved|newcomer|intro|hello|meet/.test(s)) return Sparkles;
  if (/game|gaming|bgmi|valorant|board|chess/.test(s)) return Gamepad2;
  if (/gym|fitness|workout|lift|yoga/.test(s)) return Dumbbell;
  if (/study|exam|prep|learn|book|read/.test(s)) return BookOpen;
  if (/music|jam|sing|gig|band/.test(s)) return Music;
  return Users;
}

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
      <div className="pt-4">
        <div className="space-y-2.5 px-4">
          <Skeleton className="h-9 w-1/2" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="mt-4 h-[102px] w-full rounded-3xl" />
        </div>
        <ListSkeleton count={4} />
      </div>
    );
  }


  return (
    <div className="px-4 pt-4">
      <h1 className="font-display text-[1.9rem] font-light leading-tight tracking-tight text-ink">Live vibes</h1>
      <p className="mt-1.5 text-sm text-ink-soft">Drop into a room and talk to your neighborhood right now.</p>
      <div className="mt-4" />
      <SponsoredVibe />

      <div className="stagger mt-5 space-y-3">
        {vibes.map((v, idx) => {
          const Icon = topicIcon(v);
          const hot = v.live >= 15;
          const seats = Math.min(3, v.live);
          return (
            <button
              key={v.id}
              onClick={() => router.push(`/vibe/${v.id}`)}
              className="press lift group flex w-full items-center gap-3 rounded-3xl border border-line bg-surface p-3.5 text-left"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <span className="relative shrink-0">
                <span className={`relative grid size-12 place-items-center rounded-2xl ${hot ? "bg-mint text-white" : "bg-mint-soft text-mint-deep"}`}>
                  <Icon size={22} />
                </span>
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-display text-base font-semibold text-ink">{v.title}</h3>
                <p className="mt-0.5 truncate text-[12.5px] text-ink-soft">{v.topic}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  {seats > 0 && (
                    <div className="flex -space-x-2">
                      {Array.from({ length: seats }, (_, k) => (
                        <img
                          key={k}
                          src={portraitFor(`${v.id}-s${k}`)}
                          alt=""
                          className="pop-in size-5 rounded-full border-2 border-surface object-cover"
                          style={{ animationDelay: `${120 + k * 70}ms` }}
                        />
                      ))}
                    </div>
                  )}
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-mint-deep">
                    <span className="relative flex size-1.5">
                      <span className="pulse-ring absolute inline-flex size-full rounded-full bg-mint-deep" />
                      <span className="relative inline-flex size-1.5 rounded-full bg-mint-deep" />
                    </span>
                    <span className="tnum">{v.live}</span> live
                  </span>
                  {v.neighborhood && <span className="truncate text-[11px] text-ink-faint">· {v.neighborhood}</span>}
                </div>
              </div>
              <ChevronRight size={18} className="shrink-0 text-ink-faint transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
