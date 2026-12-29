"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, MessageCircle, CalendarHeart, ChevronRight, Star } from "lucide-react";
import { fmtWhen } from "@/components/DateInvite";
import { Skeleton } from "@/components/Skeleton";
import { haptic } from "@/lib/haptics";
import { MatchOverlay, type MatchInfo } from "../MatchOverlay";

type Match = {
  id: string;
  name: string;
  age: number | null;
  neighborhood: string;
  photo: string;
  matchedAt?: string;
  chat: { convoId: string; lastText: string; at: string | null; yourTurn: boolean } | null;
};
// a deleted account keeps its whole label; there is no first name to cut
const first = (n: string) => (n === "Deleted account" ? n : n.split(" ")[0]);
type Liker = { id: string; name: string; age: number | null; photo: string; super?: boolean };
type DateRow = { convoId: string; name: string; photo: string; place: string; at: string; status: "accepted" | "pending" };

// matched in the last two days: gets the rose ring and a "New" tag
const NEW_MS = 48 * 60 * 60 * 1000;
const isNew = (m: Match) =>
  !!m.matchedAt && Date.now() - new Date(m.matchedAt).getTime() < NEW_MS;

export default function Matches() {
  const router = useRouter();
  const [data, setData] = useState<{
    matches: Match[];
    likedMe: Liker[];
    dates?: DateRow[];
  } | null>(null);
  const [note, setNote] = useState("");
  const [busyId, setBusyId] = useState("");
  const [match, setMatch] = useState<MatchInfo | null>(null);
  const [myPhoto, setMyPhoto] = useState("");

  // like back someone who already liked me: that is a match, so it gets the same moment as the deck
  async function likeBack(l: Liker) {
    if (busyId) return;
    setBusyId(l.id);
    setNote("");
    haptic("tap", "like");
    try {
      const r = await fetch("/api/dating/discover", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetId: l.id, action: "like" }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 409) {
        haptic("warning");
        setNote(`${d.yourTurn ?? "Too many"} people are waiting on a reply. Answer them, then come back for ${first(l.name)}.`);
        return;
      }
      if (!r.ok) {
        haptic("warning");
        setNote(d.error || `Couldn't like ${first(l.name)} back. Try again.`);
        return;
      }
      if (d.matched) {
        haptic("success", "match");
        setMatch(d.match ?? { id: l.id, name: l.name, photo: l.photo });
      } else {
        // saved, but it is no match: they are no longer around to match with
        setNote(`${first(l.name)} isn't available to match with any more.`);
      }
      setData((cur) => cur && { ...cur, likedMe: cur.likedMe.filter((x) => x.id !== l.id) });
    } catch {
      haptic("warning");
      setNote(`Couldn't like ${first(l.name)} back. Check your connection and try again.`);
    } finally {
      setBusyId("");
    }
  }

  async function openChat(targetId: string) {
    if (busyId) return;
    setBusyId(targetId);
    setNote("");
    try {
      const r = await fetch("/api/chat/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetId, kind: "dating" }),
      });
      const d = await r.json().catch(() => ({}));
      if (d.convoId) router.push(`/chat/${d.convoId}`);
      else {
        setMatch(null); // the match screen would cover the message
        setNote(d.error || "Couldn't open the chat. Try again.");
      }
    } catch {
      setMatch(null);
      setNote("Couldn't open the chat. Check your connection and try again.");
    }
    setBusyId("");
  }

  const [loadFailed, setLoadFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    fetch("/api/dating/matches")
      .then((r) => {
        if (!r.ok) throw new Error("matches");
        return r.json();
      })
      .then((d) =>
        setData({
          matches: d.matches ?? [],
          likedMe: d.likedMe ?? [],
          dates: d.dates ?? [],
        }),
      )
      .catch(() => setLoadFailed(true));
    fetch("/api/me/profile")
      .then((r) => r.json())
      .then((d) => setMyPhoto(d.photo ?? ""))
      .catch(() => {});
  }, [tries]);

  // "people waiting on a reply" links here with #chats: scroll there once the list exists
  const ready = Boolean(data);
  useEffect(() => {
    if (ready && location.hash === "#chats") {
      document.getElementById("chats")?.scrollIntoView({ block: "start" });
    }
  }, [ready]);

  if (!data && loadFailed)
    return (
      <div className="px-8 pt-24 text-center">
        <h1 className="mb-2 font-display text-[34px] font-semibold leading-none text-ink">Matches</h1>
        <p className="text-[15px] text-ink-soft">Couldn&apos;t load your matches. Check your connection and try again.</p>
        <button onClick={() => { setLoadFailed(false); setTries((n) => n + 1); }} className="press mt-5 h-11 rounded-full bg-rose px-6 text-[15px] font-semibold text-white">
          Try again
        </button>
      </div>
    );
  if (!data) {
    return (
      <div
        role="status"
        aria-label="Loading matches"
        className="px-4 pt-2"
      >
        <div className="space-y-2 pb-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="mb-6 flex gap-3">
          {Array.from({ length: 5 }, (_, k) => (
            <Skeleton key={k} className="size-[68px] shrink-0 rounded-full!" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }, (_, k) => (
            <Skeleton key={k} className="aspect-[3/4] w-full rounded-2xl!" />
          ))}
        </div>
      </div>
    );
  }

  const fresh = data.matches.filter(isNew);
  // matches you have talked to: your turn first, then most recent
  const chats = data.matches
    .filter((m) => m.chat)
    .sort((a, b) => Number(b.chat!.yourTurn) - Number(a.chat!.yourTurn) || +new Date(b.chat!.at ?? 0) - +new Date(a.chat!.at ?? 0));
  const quiet = data.matches.filter((m) => !m.chat);

  return (
    <div className="px-4 pt-2">
      <header className="pb-5">
        <h1 className="font-display text-[34px] font-semibold leading-none text-ink">Matches</h1>
        <p className="mt-1.5 text-[13px] text-ink-faint">
          {data.matches.length > 0
            ? `${data.matches.length} ${data.matches.length === 1 ? "match" : "matches"}${fresh.length ? ` · ${fresh.length} new` : ""}`
            : "When you both like each other, they show up here"}
        </p>
      </header>

      {note && data.likedMe.length === 0 && <p role="status" className="mb-4 text-[13px] text-ink-soft">{note}</p>}

      {/* dates both said yes to, and invites waiting on my answer: the most time-sensitive thing here */}
      {!!data.dates?.length && (
        <section className="mb-6" aria-labelledby="your-dates">
          <h2 id="your-dates" className="mb-2.5 font-display text-[22px] font-semibold text-ink">Your dates</h2>
          <div className="space-y-2">
            {data.dates.map((d) => (
              <Link
                key={d.convoId + d.at}
                href={`/chat/${d.convoId}`}
                className={`press flex items-center gap-3 rounded-2xl border bg-surface p-3 ${d.status === "accepted" ? "border-rose/40" : "border-line"}`}
              >
                <img src={d.photo} alt="" className="size-12 shrink-0 rounded-full object-cover" />
                <span className="min-w-0 flex-1">
                  <span className={`flex items-center gap-1 text-[12px] font-semibold ${d.status === "accepted" ? "text-rose" : "text-ink-faint"}`}>
                    <CalendarHeart size={12} /> {d.status === "accepted" ? `With ${first(d.name)}` : `${first(d.name)} asked you out`}
                  </span>
                  <span className="block truncate text-[15px] font-semibold text-ink">{d.place}</span>
                  <span className="block text-[12.5px] text-ink-soft">{fmtWhen(d.at)}</span>
                </span>
                {d.status === "pending" && <span className="shrink-0 rounded-full bg-rose px-2.5 py-1 text-[12px] font-semibold text-white">Answer</span>}
                <ChevronRight size={18} className="shrink-0 text-ink-faint" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* people who liked me first and are waiting on my answer: shown in full, no blur, no paywall */}
      {data.likedMe.length > 0 && (
        <section className="mb-6" aria-labelledby="liked-you">
          <div className="mb-2.5 flex items-baseline justify-between">
            <h2 id="liked-you" className="font-display text-[22px] font-semibold text-ink">Liked you</h2>
            <span className="text-[12px] text-ink-faint">Tap to like back</span>
          </div>
          <div className="no-bar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
            {data.likedMe.map((l) => (
              <button
                key={l.id}
                onClick={() => likeBack(l)}
                disabled={!!busyId}
                aria-label={`Like back ${l.name}${l.age ? `, ${l.age}` : ""}${l.super ? ", super liked you" : ""}`}
                className="press relative w-[112px] shrink-0 snap-start overflow-hidden rounded-2xl bg-surface-2 text-left disabled:opacity-70"
                style={{ boxShadow: l.super ? "0 0 0 2px var(--ember), var(--shadow-card)" : "var(--shadow-card)" }}
              >
                <img src={l.photo} alt="" className="aspect-[3/4] w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0707]/90 via-transparent via-50% to-transparent" />
                {l.super && (
                  <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-ember px-2 py-1 text-[12px] font-semibold text-bg">
                    <Star size={10} fill="currentColor" /> Super liked you
                  </span>
                )}
                <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-rose text-white" aria-hidden>
                  <Heart size={13} fill="currentColor" />
                </span>
                <p className="absolute inset-x-0 bottom-0 flex items-baseline gap-1 p-2.5 font-display text-[17px] leading-none text-white">
                  <span className="truncate">{first(l.name)}</span>
                  {l.age != null && <span className="tnum text-[14px] font-normal text-white/80">{l.age}</span>}
                </p>
              </button>
            ))}
          </div>
          {note && <p role="status" className="mt-2.5 text-[13px] text-ink-soft">{note}</p>}
        </section>
      )}

      {/* story strip: every match, newest first with a rose ring */}
      {data.matches.length > 0 && (
        <div className="no-bar -mx-4 mb-6 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
          {data.matches.map((m) => {
            const n = isNew(m);
            return (
              <button key={m.id} onClick={() => openChat(m.id)} aria-label={`Message ${m.name}`} className="press flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5">
                <span className={`rounded-full p-[2.5px] ${n ? "bg-gradient-to-br from-[#ff6a8b] via-rose to-ember" : "bg-white/10"}`}>
                  <img src={m.photo} alt="" className="size-[63px] rounded-full border-[3px] border-bg object-cover" />
                </span>
                <span className={`w-full truncate text-center text-[12px] font-medium ${n ? "text-ink" : "text-ink-soft"}`}>{first(m.name)}</span>
              </button>
            );
          })}
        </div>
      )}


      {data.matches.length === 0 ? (
        <div className="pop-in mt-4 flex flex-col items-center rounded-[32px] border border-white/[0.08] bg-white/[0.04] px-6 py-14 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-rose-soft text-rose">
            <Heart size={24} />
          </span>
          <h2 className="mt-4 font-display text-[22px] font-semibold text-ink">No matches yet</h2>
          <p className="mt-1.5 max-w-[26ch] text-sm text-ink-soft">Like a few people on Discover and the mutual ones land here</p>
          <Link href="/dating" className="press mt-5 rounded-full bg-gradient-to-r from-[#ff6a8b] to-rose-deep px-5 py-2.5 text-sm font-semibold text-white">
            Start swiping
          </Link>
        </div>
      ) : (
        <>
          {chats.length > 0 && (
            <section id="chats" className="mb-6 scroll-mt-4" aria-labelledby="chats-title">
              <h2 id="chats-title" className="mb-2.5 font-display text-[22px] font-semibold text-ink">Chats</h2>
              <div className="space-y-1.5">
                {chats.map((m) => (
                  <Link
                    key={m.id}
                    href={`/chat/${m.chat!.convoId}`}
                    className="press flex items-center gap-3 rounded-2xl border border-line bg-surface p-3"
                  >
                    <img src={m.photo} alt="" className="size-12 shrink-0 rounded-full object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold text-ink">{first(m.name)}</span>
                      <span className={`block truncate text-[13px] ${m.chat!.yourTurn ? "font-medium text-ink" : "text-ink-soft"}`}>{m.chat!.lastText}</span>
                    </span>
                    {m.chat!.yourTurn && (
                      <span className="flex shrink-0 items-center gap-1.5 text-[12px] font-semibold text-rose">
                        <span className="size-2 rounded-full bg-rose" aria-hidden /> Your turn
                      </span>
                    )}
                    <ChevronRight size={18} className="shrink-0 text-ink-faint" />
                  </Link>
                ))}
              </div>
            </section>
          )}
          {quiet.length > 0 && <h2 className="mb-3 font-display text-[22px] font-semibold text-ink">Say hello</h2>}
          <div className="stagger grid grid-cols-2 gap-3">
            {quiet.map((m) => {
              const n = isNew(m);
              // wrapper takes the stagger animation; its fill would otherwise pin transform and cancel .press
              return (
                <div key={m.id}>
                  <button
                    onClick={() => openChat(m.id)}
                    aria-label={`Message ${m.name}`}
                    className="press lift relative block aspect-[3/4] w-full overflow-hidden rounded-2xl bg-surface-2 text-left"
                    style={{ boxShadow: n ? "var(--shadow-rose)" : "var(--shadow-card)" }}
                  >
                    <img src={m.photo} alt="" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b0707]/90 via-[#0b0707]/20 via-40% to-transparent" />
                    {n && (
                      <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-rose px-2 py-1 text-[12px] font-semibold text-white">
                        <span className="size-1.5 rounded-full bg-white" /> New
                      </span>
                    )}
                    <span className="absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md" aria-hidden>
                      <MessageCircle size={15} />
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-3">
                      <p className="flex items-baseline gap-1.5 font-display text-[22px] leading-none text-white">
                        <span className="truncate">{first(m.name)}</span>
                        {m.age != null && <span className="tnum text-[17px] font-normal text-white/80">{m.age}</span>}
                      </p>
                      <p className="mt-1 truncate text-[12px] text-white/70">{m.neighborhood}</p>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}

      <AnimatePresence>
        {match && (
          <MatchOverlay
            match={match}
            myPhoto={myPhoto}
            dismissLabel="Later"
            onClose={() => {
              setMatch(null);
              // they are a match now: refresh so they show up under Say hello
              fetch("/api/dating/matches").then((r) => r.json()).then((d) => setData((cur) => cur && { ...cur, matches: d.matches ?? cur.matches })).catch(() => {});
            }}
            onChat={() => openChat(match.id)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
