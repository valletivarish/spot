"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Ban, Flag, Lock, MapPin, MessageCircle, MoreHorizontal } from "lucide-react";
import { FollowButton } from "@/components/FollowButton";
import { FriendButton } from "@/components/FriendButton";
import { Skeleton } from "@/components/Skeleton";
import type { FollowStatus } from "@/lib/follows";
import type { FriendStatus } from "@/lib/friends";
import { haptic } from "@/lib/haptics";
import { Oops, useOops } from "../../plans/oops";
import { RetryCard } from "@/components/RetryCard";

type P = {
  id: string; self: boolean; name: string; photo: string; place: string; bio: string; age: number | null; private: boolean; work: string[]; interests: string[]; films: string[]; sharedFilms: string[];
  posts: { id: string; text: string; image: string | null; audience: string | null }[]; locked: boolean;
  counts: { friends: number; followers: number; following: number }; mutual: number; friend: FriendStatus; follow: FollowStatus; followsYou: boolean;
};

export default function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [p, setP] = useState<P | null>(null);
  const [gone, setGone] = useState("");
  const [failed, setFailed] = useState(false);
  const [working, setWorking] = useState(false); // message / block in flight
  const [menu, setMenu] = useState<"" | "open" | "block">("");
  const [msg, oops] = useOops();

  const load = useCallback(() => {
    fetch(`/api/meet/people/${id}`)
      .then(async (r) => (r.ok ? setP(await r.json()) : r.status === 404 ? setGone("This profile isn't available") : setFailed(true)))
      .catch(() => setFailed(true));
  }, [id]);
  useEffect(() => load(), [load]);

  const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  async function message() {
    if (working) return;
    haptic("tap", "send");
    setWorking(true);
    const d = await (await post("/api/chat/start", { targetId: id, kind: "friends" }))?.json().catch(() => null);
    if (d?.convoId) router.push(`/chat/${d.convoId}`);
    else {
      setWorking(false);
      oops("Couldn't open the chat. Try again.");
    }
  }
  async function report() {
    setMenu("");
    oops((await post("/api/safety/report", { targetId: id, reason: "fake profile" }))?.ok ? "Thanks. Our team will take a look." : "Couldn't send that. Try again.");
  }
  async function block() {
    if (working) return;
    setWorking(true);
    if ((await post("/api/safety/block", { targetId: id, action: "block" }))?.ok) router.back();
    else {
      setWorking(false);
      oops("Couldn't block. Try again.");
    }
  }

  const back = (
    <button onClick={() => router.back()} aria-label="Back" className="press grid size-10 place-items-center rounded-full bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-card)" }}><ArrowLeft size={18} /></button>
  );
  if (gone) return <div className="px-4 pt-3">{back}<p role="alert" className="py-20 text-center text-[15px] text-ink-soft">{gone}</p></div>;
  if (failed && !p) return <div className="px-4 pt-3">{back}<div className="mt-10"><RetryCard title="Couldn't load this profile" className="mx-0" onRetry={() => { setFailed(false); load(); }} /></div></div>;
  if (!p) return <div className="space-y-4 px-4 pt-3" role="status" aria-label="Loading profile">{back}<Skeleton className="mx-auto size-28 rounded-full!" /><Skeleton className="h-40 w-full rounded-3xl!" /></div>;

  const first = p.name.split(" ")[0];
  return (
    <div className="px-4 pb-10 pt-3">
      <Oops msg={msg} />
      <div className="flex items-center justify-between">
        {back}
        {!p.self && (
          <div className="relative">
            <button onClick={() => setMenu(menu ? "" : "open")} aria-label="More" aria-expanded={!!menu} className="press grid size-10 place-items-center rounded-full text-ink-soft"><MoreHorizontal size={20} /></button>
            {menu && (
              <div className="absolute right-0 top-11 z-20 w-56 overflow-hidden rounded-2xl border border-line bg-surface p-1" style={{ boxShadow: "var(--shadow-pop)" }}>
                <button onClick={report} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-3 text-left text-[14.5px] font-semibold text-ink"><Flag size={16} /> Report as fake</button>
                <button onClick={() => (menu === "block" ? block() : setMenu("block"))} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-3 text-left text-[14.5px] font-semibold text-rose"><Ban size={16} /> {menu === "block" ? "Tap again to block" : `Block ${first}`}</button>
              </div>
            )}
          </div>
        )}
      </div>

      <header className="mt-1 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" decoding="async" src={p.photo} alt={p.name} className="mx-auto size-28 rounded-full object-cover" style={{ boxShadow: "var(--shadow-pop)" }} />
        <h1 className="mt-3 font-display text-[30px] font-semibold leading-tight text-ink">{p.name}{p.age != null && <span className="tnum font-normal text-ink-soft">, {p.age}</span>}</h1>
        <p className="mt-1 flex items-center justify-center gap-1 text-[14px] text-ink-soft"><MapPin size={14} /> {p.place}</p>
        {p.private && (
          <p className="mt-1 flex items-center justify-center gap-1.5 text-[13px] text-ink-soft"><Lock size={13} /> Private account</p>
        )}
        {p.followsYou && <p className="mt-2 inline-block rounded-full bg-mint-soft px-3 py-1 text-[12.5px] font-semibold text-mint-deep">Follows you</p>}
      </header>

      <dl className="mt-5 grid grid-cols-3 divide-x divide-line text-center">
        {([["friends", p.counts.friends], ["followers", p.counts.followers], ["following", p.counts.following]] as const).map(([l, n]) => (
          <div key={l}><dd className="tnum font-display text-[22px] font-semibold text-ink">{n}</dd><dt className="text-[12.5px] text-ink-soft">{l}</dt></div>
        ))}
      </dl>
      {p.mutual > 0 && <p className="mt-2 text-center text-[13px] text-mint-deep">{p.mutual} {p.mutual === 1 ? "friend" : "friends"} in common</p>}

      {p.self ? (
        <Link href="/meet/you/edit" className="press mt-5 flex h-11 items-center justify-center rounded-full bg-surface-2 text-[14.5px] font-semibold text-ink">Edit profile</Link>
      ) : (
        <div className="mt-5 flex items-center justify-center gap-2">
          <FollowButton id={p.id} name={first} status={p.follow} onChange={(follow) => setP({ ...p, follow, counts: { ...p.counts, followers: p.counts.followers + (follow === "following" ? 1 : 0) - (p.follow === "following" ? 1 : 0) } })} onError={oops} />
          <FriendButton targetId={p.id} name={first} status={p.friend} onChange={(friend) => setP({ ...p, friend })} onError={oops} />
          <button onClick={message} disabled={working} aria-label={`Message ${first}`} className="press grid size-10 place-items-center rounded-full bg-surface-2 text-ink disabled:opacity-60"><MessageCircle size={17} /></button>
        </div>
      )}

      {p.bio && <p className="mt-6 whitespace-pre-line text-center text-[15.5px] leading-relaxed text-ink">{p.bio}</p>}
      {(p.work.length > 0 || p.interests.length > 0) && (
        <section className="mt-6 space-y-4 rounded-[28px] border border-line bg-surface p-5">
          {([["Does", p.work], ["Into", p.interests]] as const).map(([t, l]) => l.length > 0 && (
            <div key={t}>
              <h2 className="text-[13px] font-semibold text-ink-soft">{t}</h2>
              <div className="mt-2 flex flex-wrap gap-2">{l.map((x) => <span key={x} className="rounded-full bg-surface-2 px-3 py-1.5 text-[13.5px] font-medium text-ink">{x}</span>)}</div>
            </div>
          ))}
        </section>
      )}

      {p.films.length > 0 && (
        <section className="mt-3 rounded-[28px] border border-line bg-surface p-5">
          <h2 className="text-[13px] font-semibold text-ink-soft">Would watch again</h2>
          <ul className="mt-1.5 divide-y divide-line">
            {p.films.map((f) => (
              <li key={f} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 break-words font-display text-[18px] font-semibold leading-snug text-ink">{f}</span>
                {p.sharedFilms.includes(f) && <span className="shrink-0 rounded-full bg-mint-soft px-2.5 py-1 text-[12px] font-semibold text-mint-deep">You too</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6">
        <h2 className="px-1 font-display text-[21px] font-semibold text-ink">Posts</h2>
        {p.locked ? (
          <p className="mt-3 rounded-[28px] border border-line bg-surface px-6 py-8 text-center text-[14.5px] text-ink-soft"><Lock size={18} className="mx-auto mb-2 text-ink" />{first}&apos;s posts are for friends and followers. Ask to follow to see them.</p>
        ) : p.posts.length === 0 ? (
          <p className="mt-2 px-1 text-[14px] text-ink-soft">Nothing here for you yet.</p>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {p.posts.map((x) => (
              <li key={x.id} className="relative aspect-square overflow-hidden rounded-2xl bg-surface" style={{ boxShadow: "var(--shadow-card)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {x.image ? <img src={x.image} alt={x.text} loading="lazy" className="size-full object-cover" /> : <p className="line-clamp-6 p-3.5 font-display text-[16px] leading-snug text-ink">{x.text}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
