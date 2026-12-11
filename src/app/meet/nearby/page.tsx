"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Loader2, MapPin, Radio, Users } from "lucide-react";
import { Avatars, LiveDot, Tick } from "@/components/ui";
import { Skeleton } from "@/components/Skeleton";
import { SponsoredVibe } from "@/components/SponsoredVibe";
import { coverFor } from "@/lib/covers";
import { Board } from "@/components/Board";
import { groupRooms, placesLabel, type RoomGroup, type Room as BaseRoom } from "@/lib/rooms";
import { haptic } from "@/lib/haptics";

type Room = BaseRoom;
type Person = { id: string; name: string; age: number; neighborhood: string; sameArea: boolean; shared: string[]; photo: string };
type Tab = "rooms" | "people" | "board";

const EASE = [0.16, 1, 0.3, 1] as const;
const POLL_MS = 15000;

export default function Nearby({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const asked = use(searchParams).tab;
  const initial: Tab = asked === "people" || asked === "board" ? asked : "rooms";
  const [tab, setTab] = useState<Tab>(initial);
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [area, setArea] = useState("");
  const reduce = useReducedMotion();

  useEffect(() => {
    fetch("/api/meet/people")
      .then((r) => r.json())
      .then((d) => {
        setPeople(d.people ?? []);
        setArea(d.you?.neighborhood ?? "");
      })
      .catch(() => setPeople([]));
  }, []);

  // Rooms are live, so their counts refresh while the screen is visible.
  useEffect(() => {
    const load = () =>
      fetch("/api/meet/vibes")
        .then((r) => r.json())
        .then((d) => setRooms(d.vibes ?? []))
        .catch(() => setRooms((r) => r ?? []));
    load();
    const t = setInterval(() => !document.hidden && load(), POLL_MS);
    return () => clearInterval(t);
  }, []);

  function pick(t: Tab) {
    if (t !== tab) haptic("tick");
    setTab(t);
    window.history.replaceState(null, "", `?tab=${t}`);
  }

  const groups = groupRooms(rooms ?? []);
  const inRooms = groups.reduce((n, r) => n + r.live, 0);

  return (
    <div className="px-4 pt-3">
      <h1 className="font-display text-[34px] font-semibold leading-none text-ink">Nearby</h1>
      <div className="mt-2 flex h-5 items-center gap-2 text-[14px] text-ink-soft">
        {rooms && people ? (
          <>
            {inRooms > 0 && <LiveDot />}
            <span className="truncate">
              {area && <span className="font-semibold text-ink">{area}</span>}
              {area && " · "}
              {inRooms > 0 ? (
                <>
                  <Tick n={inRooms} /> people in live rooms
                </>
              ) : (
                "Quiet right now"
              )}
            </span>
          </>
        ) : (
          <Skeleton className="h-4 w-3/4" />
        )}
      </div>

      <div role="tablist" aria-label="Nearby" className="mt-5 flex rounded-full bg-surface-2 p-1">
        {(
          [
            ["rooms", "Live rooms", rooms ? groups.length : undefined],
            ["people", "People", people?.length],
            ["board", "Board", undefined],
          ] as const
        ).map(([key, label, count]) => {
          const active = tab === key;
          return (
            <button
              key={key}
              role="tab"
              aria-selected={active}
              onClick={() => pick(key)}
              className={`relative flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold transition-colors duration-200 ${
                active ? "text-ink" : "text-ink-soft"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="nearby-tab"
                  className="absolute inset-0 rounded-full bg-surface"
                  style={{ boxShadow: "var(--shadow-card)" }}
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                />
              )}
              <span className="relative">{label}</span>
              {typeof count === "number" && <span className={`tnum relative text-[12px] ${active ? "text-mint-deep" : "text-ink-faint"}`}>{count}</span>}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          role="tabpanel"
          initial={{ opacity: 0, y: reduce ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : -4 }}
          transition={{ duration: 0.2, ease: EASE }}
          className="mt-5"
        >
          {tab === "rooms" ? (
            <>
              <Rooms rooms={rooms ? groups : null} />
              <SpotlightEntry />
            </>
          ) : tab === "people" ? (
            <People people={people} />
          ) : (
            <Board />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Rooms({ rooms }: { rooms: RoomGroup[] | null }) {
  if (!rooms)
    return (
      <div role="status" aria-label="Loading">
        <Skeleton className="h-[212px] w-full rounded-[28px]" />
        <div className="mt-3 grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-[164px] rounded-3xl" />
          ))}
        </div>
      </div>
    );
  if (!rooms.length)
    return (
      <Empty icon={<Radio size={22} />} text="No rooms are open around you right now" action="Start a plan" href="/meet/create" />
    );

  const [top, ...rest] = rooms;
  return (
    <div className="stagger space-y-3">
      <FeaturedRoom room={top} />
      <div className="stagger grid grid-cols-2 gap-3">
        {rest.slice(0, 6).map((r) => (
          <RoomTile key={r.id} room={r} />
        ))}
      </div>
      <SponsoredVibe />
      {rest.length > 6 && (
        <div className="stagger grid grid-cols-2 gap-3">
          {rest.slice(6).map((r) => (
            <RoomTile key={r.id} room={r} />
          ))}
        </div>
      )}
    </div>
  );
}

function FeaturedRoom({ room }: { room: RoomGroup }) {
  return (
    <Link
      href={`/vibe/${room.id}`}
      className="press relative block overflow-hidden rounded-[28px] bg-mint p-5 text-white"
      style={{ boxShadow: "var(--shadow-mint)" }}
    >
      {/* soft depth inside the tile: a darker mint pooling at the bottom-right */}
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_100%_100%,rgba(5,60,32,0.45),transparent_60%)]" />
      <div className="relative">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/18 px-2.5 py-1 text-[12px] font-semibold backdrop-blur">
            <LiveDot className="bg-white" />
            Busiest right now
          </span>
          <span className="min-w-0 truncate text-[13px] text-white/80">{placesLabel(room.places)}</span>
        </div>
        <h2 className="mt-5 max-w-[16ch] font-display text-[28px] font-semibold leading-[1.05] text-balance">{room.title}</h2>
        {room.topic && <p className="mt-1.5 line-clamp-1 text-[14px] text-white/80">{room.topic}</p>}
        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {room.faces?.length ? <Avatars photos={room.faces} max={4} size={34} ring="ring-mint" /> : null}
            <span className="text-[15px] text-white/85">
              <Tick n={room.live} className="font-semibold text-white" /> here
            </span>
          </div>
          <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[14px] font-semibold text-mint-deep">
            Join <ArrowRight size={16} />
          </span>
        </div>
      </div>
    </Link>
  );
}

function RoomTile({ room }: { room: RoomGroup }) {
  const live = room.live > 0;
  return (
    <Link href={`/vibe/${room.id}`} className="press flex min-h-[164px] flex-col rounded-3xl bg-mint-soft p-4">
      <span className="flex items-center gap-1.5 text-[12px] font-semibold text-mint-deep">
        {live ? <LiveDot className="bg-mint-deep" /> : <span className="size-2 rounded-full bg-mint-deep/30" />}
        {live ? (
          <span>
            <Tick n={room.live} /> here
          </span>
        ) : (
          "Quiet"
        )}
      </span>
      <h3 className="mt-2.5 line-clamp-2 font-display text-[18px] font-semibold leading-[1.15] text-ink">{room.title}</h3>
      <p className="mt-1 line-clamp-1 text-[12px] text-ink-soft">{placesLabel(room.places)}</p>
      <div className="mt-auto pt-3">{room.faces?.length ? <Avatars photos={room.faces} max={4} size={28} ring="ring-mint-soft" /> : null}</div>
    </Link>
  );
}

function People({ people }: { people: Person[] | null }) {
  const router = useRouter();
  const [opening, setOpening] = useState<string | null>(null);

  async function sayHi(targetId: string) {
    haptic("tap", "send");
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

  if (!people)
    return (
      <div role="status" aria-label="Loading" className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="aspect-[3/4] rounded-3xl" />
        ))}
      </div>
    );
  if (!people.length) return <Empty icon={<Users size={22} />} text="Nobody new around you yet" action="Browse plans" href="/meet/plans" />;

  return (
    <div className="stagger grid grid-cols-2 gap-3">
      {people.map((p) => (
        <div key={p.id} className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.photo} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
          <div className="photo-scrim absolute inset-0" />
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/35 to-transparent" />
          {(p.shared[0] || p.sameArea) && (
            <span className="absolute left-2.5 top-2.5 inline-flex max-w-[calc(100%-20px)] items-center gap-1 truncate rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/25 backdrop-blur-md">
              {p.shared[0] ? (
                p.shared.length > 1 ? `${p.shared[0]} +${p.shared.length - 1}` : p.shared[0]
              ) : (
                <>
                  <MapPin size={11} /> Your area
                </>
              )}
            </span>
          )}
          <div className="absolute inset-x-0 bottom-0 flex items-end gap-2 p-3">
            <div className="min-w-0 flex-1 text-white">
              <p className="truncate font-display text-[19px] font-semibold leading-tight">
                {p.name.split(" ")[0]} <span className="tnum text-[15px] font-normal text-white/75">{p.age}</span>
              </p>
              <p className="truncate text-[12px] text-white/75">{p.neighborhood}</p>
            </div>
            <button
              onClick={() => sayHi(p.id)}
              disabled={opening !== null}
              aria-label={`Say hi to ${p.name}`}
              className="press grid size-10 shrink-0 place-items-center rounded-full bg-white text-mint-deep transition-opacity duration-150 disabled:opacity-70"
            >
              {opening === p.id ? <Loader2 size={17} className="animate-spin" /> : <HiIcon />}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

// A small waving hand drawn as a line icon, so "Say hi" reads at a glance.
function HiIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M18 11V6a2 2 0 0 0-4 0v5" />
      <path d="M14 10V4a2 2 0 0 0-4 0v6" />
      <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
      <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
    </svg>
  );
}

function SpotlightEntry() {
  return (
    <Link href="/meet/spotlight" className="press relative mt-6 block h-[148px] overflow-hidden rounded-[28px] bg-hero text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={coverFor("city", "spotlight", 900)} alt="" className="absolute inset-0 size-full object-cover opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-r from-hero via-hero/70 to-transparent" />
      <div className="relative flex h-full flex-col justify-between p-5">
        <span className="text-[13px] text-white/70">City spotlight</span>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="font-display text-[22px] font-semibold leading-tight">Fly over Hyderabad in 3D</p>
            <p className="mt-0.5 text-[13px] text-white/70">Hi-Tech City, Charminar, Tank Bund</p>
          </div>
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-white/15 backdrop-blur">
            <ArrowUpRight size={18} />
          </span>
        </div>
      </div>
    </Link>
  );
}

function Empty({ icon, text, action, href }: { icon: React.ReactNode; text: string; action: string; href: string }) {
  return (
    <div className="flex flex-col items-center rounded-3xl bg-surface px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-mint-soft text-mint-deep">{icon}</span>
      <p className="mt-3 text-[15px] text-ink-soft">{text}</p>
      <Link href={href} className="press mt-4 inline-flex h-10 items-center rounded-full bg-mint px-5 text-[14px] font-semibold text-white">
        {action}
      </Link>
    </div>
  );
}
