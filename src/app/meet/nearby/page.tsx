"use client";

import { use, useCallback, useEffect, useState } from "react";
import { cityByName } from "@/lib/cities";
import { landmarksFor } from "@/lib/geo";
import Link from "next/link";
import { redirect, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChevronRight, Loader2, MessageCircle, Radio, Users, X } from "lucide-react";
import { Avatars, LiveDot, Tick } from "@/components/ui";
import { Skeleton } from "@/components/Skeleton";
import { SponsoredVibe } from "@/components/SponsoredVibe";
import { coverFor } from "@/lib/covers";
import { groupRooms, placesLabel, type RoomGroup, type Room as BaseRoom } from "@/lib/rooms";
import { haptic } from "@/lib/haptics";
import { FriendButton, friendAction } from "@/components/FriendButton";
import type { FriendStatus } from "@/lib/friends";
import { Oops, errorOf, useOops } from "../plans/oops";
import { RetryCard } from "@/components/RetryCard";

type Room = BaseRoom;
type Person = { id: string; name: string; samePlan: string | null; neighborhood: string; sameArea: boolean; newHere?: boolean; shared: string[]; film?: string | null; photo: string; friend: FriendStatus; mutual: number };
type Tab = "rooms" | "people";

const EASE = [0.16, 1, 0.3, 1] as const;
const POLL_MS = 15000;

export default function Nearby({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const asked = use(searchParams).tab;
  // the board grew into the Home feed
  if (asked === "board") redirect("/meet");
  const initial: Tab = asked === "people" ? asked : "rooms";
  const [tab, setTab] = useState<Tab>(initial);
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  // friends who aren't in the People list (it only shows the closest matches)
  const [offList, setOffList] = useState(0);
  const [peopleFailed, setPeopleFailed] = useState(false);
  const [roomsFailed, setRoomsFailed] = useState(false);
  const reduce = useReducedMotion();

  const loadPeople = useCallback(() => {
    fetch("/api/meet/people")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        setPeopleFailed(false);
        setPeople(d.people ?? []);
        const listed = ((d.people ?? []) as Person[]).filter((p) => p.friend === "friends").length;
        setOffList(Math.max(0, (d.friendCount ?? 0) - listed));
        setArea(d.you?.neighborhood ?? "");
        setCity(d.you?.city ?? "");
      })
      .catch(() => {
        setPeopleFailed(true);
        setPeople((cur) => cur ?? []);
      });
  }, []);
  useEffect(() => loadPeople(), [loadPeople]);

  const loadRooms = useCallback(
    () =>
      fetch("/api/meet/vibes")
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((d) => {
          setRooms(d.vibes ?? []);
          setRoomsFailed(false);
        })
        .catch(() => {
          setRoomsFailed(true);
          setRooms((r) => r ?? []);
        }),
    [],
  );
  // Rooms are live, so their counts refresh while the screen is visible.
  useEffect(() => {
    loadRooms();
    const t = setInterval(() => !document.hidden && loadRooms(), POLL_MS);
    return () => clearInterval(t);
  }, [loadRooms]);

  function pick(t: Tab) {
    if (t !== tab) haptic("tick");
    setTab(t);
    window.history.replaceState(null, "", `?tab=${t}`);
  }

  // A card links to one room, so it shows that room's own count: the same number the room shows inside.
  const groups = groupRooms(rooms ?? []).map((g) => ({ ...g, live: rooms?.find((r) => r.id === g.id)?.live ?? g.live }));
  const inRooms = groups.reduce((n, r) => n + r.live, 0);
  // a city with no rooms: People is the whole screen (a failed load is not "none")
  const noRooms = rooms !== null && !roomsFailed && groups.length === 0;
  const shown: Tab = noRooms ? "people" : tab;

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
                  <Tick n={inRooms} /> active in rooms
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
            ["rooms", "Rooms", rooms ? groups.length : undefined],
            ["people", "People", people?.length],
          ] as const
        )
          .filter(([key]) => !(noRooms && key === "rooms"))
          .map(([key, label, count]) => {
          const active = shown === key;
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
          key={shown}
          role="tabpanel"
          initial={{ opacity: 0, y: reduce ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : -4 }}
          transition={{ duration: 0.2, ease: EASE }}
          className="mt-5"
        >
          {shown === "rooms" ? (
            <>
              <Rooms rooms={rooms ? groups : null} failed={roomsFailed && !groups.length} onRetry={() => { setRoomsFailed(false); setRooms(null); loadRooms(); }} />
              {/* the 3D tour needs a skyline we know; other cities get it when they launch */}
              {cityByName(city) && <SpotlightEntry city={city} />}
            </>
          ) : (
            <People people={people} setPeople={setPeople} offList={offList} failed={peopleFailed} onRetry={() => { setPeopleFailed(false); setPeople(null); loadPeople(); }} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Rooms({ rooms, failed, onRetry }: { rooms: RoomGroup[] | null; failed: boolean; onRetry: () => void }) {
  if (failed) return <RetryCard title="Couldn't load rooms" className="" onRetry={onRetry} />;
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
          <span className="inline-flex items-center gap-2 rounded-full bg-black/25 px-2.5 py-1 text-[12px] font-semibold backdrop-blur">
            {room.live > 0 && <LiveDot className="bg-white" />}
            {room.live > 0 ? "Busiest right now" : "Good place to start"}
          </span>
          <span className="min-w-0 truncate text-[13px] text-white">{placesLabel(room.places)}</span>
        </div>
        <h2 className="mt-5 max-w-[16ch] font-display text-[28px] font-semibold leading-[1.05] text-balance">{room.title}</h2>
        {room.topic && <p className="mt-1.5 line-clamp-1 text-[14px] text-white">{room.topic}</p>}
        <div className="mt-5 flex items-end justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {room.faces?.length ? <Avatars photos={room.faces} max={4} size={34} ring="ring-mint" /> : null}
            <span className="text-[15px] text-white">
              {room.live > 0 ? <><Tick n={room.live} className="font-semibold text-white" /> active</> : "Quiet, say hi first"}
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
            <Tick n={room.live} /> active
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

/** What you have in common, first: mutual friends, a plan you're both going to, shared interests, then the area. */
function common(p: Person) {
  if (p.friend === "friends") return "Friends";
  if (p.mutual) return `${p.mutual} mutual ${p.mutual === 1 ? "friend" : "friends"}`;
  if (p.samePlan) return `Also going to ${p.samePlan}`;
  if (p.film) return `Would also watch ${p.film} again`;
  if (p.newHere) return p.shared.length ? `New in town · into ${p.shared[0]}` : "New in town · say hi";
  if (p.shared.length) return `Also into ${p.shared.slice(0, 2).join(" and ")}${p.shared.length > 2 ? ` and ${p.shared.length - 2} more` : ""}`;
  return p.sameArea ? "Lives in your area" : "";
}

function People({
  people,
  setPeople,
  offList,
  failed,
  onRetry,
}: {
  failed: boolean;
  onRetry: () => void;
  people: Person[] | null;
  setPeople: React.Dispatch<React.SetStateAction<Person[] | null>>;
  offList: number;
}) {
  const router = useRouter();
  const [opening, setOpening] = useState<string | null>(null);
  const [msg, oops] = useOops();

  const setStatus = (id: string, friend: FriendStatus) => setPeople((cur) => cur?.map((p) => (p.id === id ? { ...p, friend } : p)) ?? cur);

  async function decline(p: Person) {
    haptic("tick");
    setStatus(p.id, "none");
    try {
      await friendAction(p.id, "decline");
    } catch (e) {
      setStatus(p.id, "received");
      oops((e as Error).message);
    }
  }

  async function sayHi(targetId: string) {
    haptic("tap", "send");
    setOpening(targetId);
    try {
      const r = await fetch("/api/meet/hi", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetId }),
      });
      const d = r.ok ? await r.json() : null;
      if (d?.convoId) return router.push(`/chat/${d.convoId}`);
      oops(await errorOf(r, "Couldn't say hi. Try again."));
    } catch {
      oops("Couldn't say hi. Try again.");
    }
    setOpening(null);
  }

  if (!people)
    return (
      <div role="status" aria-label="Loading" className="space-y-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-[76px] rounded-3xl" />
        ))}
      </div>
    );
  if (failed && !people.length) return <RetryCard title="Couldn't load people" className="" onRetry={onRetry} />;
  if (!people.length) return <Empty icon={<Users size={22} />} text="Nobody new around you yet" action="Browse plans" href="/meet/plans" />;

  // Requests waiting on you sit on top until you answer them.
  const asks = people.filter((p) => p.friend === "received");
  const rest = people.filter((p) => p.friend !== "received");
  const friendCount = offList + people.filter((p) => p.friend === "friends").length;

  return (
    <>
      <Oops msg={msg} />
      {asks.length > 0 && (
        <section aria-label="Friend requests" className="mb-5 rounded-[28px] bg-mint-soft p-3">
          <div className="flex items-center justify-between px-1.5 pb-2.5 pt-0.5">
            <h2 className="font-display text-[18px] font-semibold text-mint-deep">
              {asks.length} {asks.length === 1 ? "person wants" : "people want"} to be friends
            </h2>
          </div>
          <ul className="space-y-2">
            {asks.map((p) => (
              <li key={p.id} className="@container flex items-center gap-3 rounded-3xl bg-surface p-2.5 pr-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.photo} alt="" loading="lazy" className="size-11 shrink-0 rounded-full object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-ink">{p.name.split(" ")[0]}</p>
                  <p className="truncate text-[12.5px] text-ink-soft">{p.mutual ? `${p.mutual} mutual · ` : ""}{p.neighborhood}</p>
                </div>
                <button
                  onClick={() => decline(p)}
                  aria-label={`Decline ${p.name}'s friend request`}
                  className="press grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-soft"
                >
                  <X size={17} />
                </button>
                <FriendButton targetId={p.id} name={p.name} status={p.friend} onChange={(s) => setStatus(p.id, s)} onError={oops} labelClassName="hidden @[21rem]:inline" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link href="/meet/you/friends" className="press mb-3 flex min-h-10 items-center justify-between px-1 text-[13px] font-semibold text-mint-deep">
        <span>
          {friendCount > 0 ? `${friendCount} ${friendCount === 1 ? "friend" : "friends"}` : "Add people you've met at plans"}
        </span>
        <span className="flex items-center gap-0.5">
          Your friends <ChevronRight size={15} />
        </span>
      </Link>

      <ul className="stagger space-y-2">
        {rest.map((p) => {
          const why = common(p);
          return (
            <li key={p.id} className="@container flex items-center gap-3 rounded-3xl bg-surface p-3 pr-3" style={{ boxShadow: "var(--shadow-card)" }}>
              <Link href={`/meet/people/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.photo} alt="" loading="lazy" className="size-12 shrink-0 rounded-full object-cover" />
                <div className="min-w-0 flex-1">
                {why && <p className="truncate text-[13px] font-semibold text-mint-deep">{why}</p>}
                <p className="truncate text-[15px] font-semibold text-ink">
                  {p.name.split(" ")[0]} <span className="font-normal text-ink-faint">· {p.neighborhood}</span>
                </p>
                </div>
              </Link>
              <button
                onClick={() => sayHi(p.id)}
                disabled={opening !== null}
                aria-label={`Say hi to ${p.name}`}
                className="press grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-soft transition-opacity duration-150 disabled:opacity-70"
              >
                {opening === p.id ? <Loader2 size={16} className="animate-spin" /> : p.friend === "friends" ? <MessageCircle size={17} /> : <HiIcon />}
              </button>
              <FriendButton targetId={p.id} name={p.name} status={p.friend} onChange={(s) => setStatus(p.id, s)} onError={oops} labelClassName="hidden @[21rem]:inline" />
            </li>
          );
        })}
      </ul>
    </>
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

function SpotlightEntry({ city }: { city: string }) {
  const known = cityByName(city);
  const stops = landmarksFor(city).slice(0, 3).map((l) => l.name).join(", ");
  return (
    <Link href="/meet/spotlight" className="press relative mt-6 block h-[148px] overflow-hidden rounded-[28px] bg-hero text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img loading="lazy" decoding="async" src={coverFor("city", "spotlight", 900)} alt="" className="absolute inset-0 size-full object-cover opacity-70" />
      <div className="absolute inset-0 bg-gradient-to-r from-hero via-hero/70 to-transparent" />
      <div className="relative flex h-full flex-col justify-between p-5">
        <span className="text-[13px] text-white/70">City spotlight</span>
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="font-display text-[22px] font-semibold leading-tight">Fly over {known?.name} in 3D</p>
            <p className="mt-0.5 text-[13px] text-white/70">{stops}</p>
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
