"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FollowButton, followAction } from "@/components/FollowButton";
import type { FollowStatus } from "@/lib/follows";
import { ArrowLeft, Loader2, MessageCircle, UserMinus, Users, X } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import { FriendButton, friendAction } from "@/components/FriendButton";
import { haptic } from "@/lib/haptics";
import type { FriendStatus } from "@/lib/friends";
import { Oops, useOops } from "../../plans/oops";

type Person = { id: string; name: string; neighborhood: string; photo: string; status: FriendStatus; mutual: number; since: string };
type Data = { friends: Person[]; incoming: Person[]; outgoing: Person[] };

function FriendsTab({ onCount }: { onCount: (n: number) => void }) {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [msg, oops] = useOops();

  useEffect(() => {
    fetch("/api/meet/friends")
      .then((r) => r.json())
      .then((d) => (Array.isArray(d.friends) ? setData(d) : setFailed(true)))
      .catch(() => setFailed(true));
  }, []);

  // Move someone between the three lists to match their new status.
  function place(p: Person, status: FriendStatus) {
    setData((cur) => {
      if (!cur) return cur;
      const strip = (l: Person[]) => l.filter((x) => x.id !== p.id);
      const next = { friends: strip(cur.friends), incoming: strip(cur.incoming), outgoing: strip(cur.outgoing) };
      const moved = { ...p, status, since: new Date().toISOString() };
      if (status === "friends") next.friends = [moved, ...next.friends];
      if (status === "sent") next.outgoing = [moved, ...next.outgoing];
      if (status === "received") next.incoming = [moved, ...next.incoming];
      return next;
    });
  }

  async function act(p: Person, action: "decline" | "cancel" | "remove") {
    haptic("tick");
    setConfirm(null);
    place(p, "none");
    try {
      await friendAction(p.id, action);
    } catch (e) {
      place(p, p.status);
      oops((e as Error).message);
    }
  }

  async function message(id: string) {
    haptic("tap", "send");
    setOpening(id);
    try {
      const r = await fetch("/api/chat/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetId: id, kind: "friends" }),
      });
      const d = r.ok ? await r.json() : null;
      if (d?.convoId) return router.push(`/chat/${d.convoId}`);
      oops("Couldn't open the chat. Try again.");
    } catch {
      oops("Couldn't open the chat. Try again.");
    }
    setOpening(null);
  }

  const count = data?.friends.length ?? 0;
  useEffect(() => {
    if (data) onCount(count);
  }, [data, count, onCount]);

  return (
    <div>
      <Oops msg={msg} />
      {failed ? (
        <p className="mt-8 text-center text-[14px] text-ink-soft">Couldn&apos;t load your friends. Go back and try again.</p>
      ) : !data ? (
        <div role="status" aria-label="Loading friends" className="mt-6 space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[72px] rounded-3xl!" />
          ))}
        </div>
      ) : (
        <>
          {data.incoming.length > 0 && (
            <Section title="Requests" count={data.incoming.length} tone>
              {data.incoming.map((p) => (
                <Row key={p.id} p={p} sub={p.mutual ? `${p.mutual} mutual · ${p.neighborhood}` : p.neighborhood}>
                  <button
                    onClick={() => act(p, "decline")}
                    aria-label={`Decline ${p.name}'s friend request`}
                    className="press grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-soft"
                  >
                    <X size={17} />
                  </button>
                  <FriendButton targetId={p.id} name={p.name} status="received" onChange={(s) => place(p, s)} onError={oops} labelClassName={LABEL} />
                </Row>
              ))}
            </Section>
          )}

          <Section title="Your friends" count={count}>
            {count === 0 ? (
              <div className="flex flex-col items-center rounded-3xl border border-line bg-surface px-6 py-8 text-center">
                <span className="grid size-12 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
                  <Users size={20} />
                </span>
                <p className="mt-3 max-w-[30ch] text-[14px] text-ink-soft">Met someone at a plan? Find them in Nearby and add them.</p>
                <Link href="/meet/nearby?tab=people" className="press mt-3 rounded-full bg-mint px-4 py-2 text-[13px] font-semibold text-white">
                  Find people nearby
                </Link>
              </div>
            ) : (
              data.friends.map((p) => (
                <Row key={p.id} p={p} sub={p.mutual ? `${p.mutual} mutual · ${p.neighborhood}` : p.neighborhood}>
                  {confirm === p.id ? (
                    <>
                      <button onClick={() => setConfirm(null)} className="press h-10 shrink-0 rounded-full bg-surface-2 px-3.5 text-[13px] font-semibold text-ink-soft">
                        Keep
                      </button>
                      <button onClick={() => act(p, "remove")} className="press h-10 shrink-0 rounded-full bg-rose px-3.5 text-[13px] font-semibold text-white">
                        Unfriend
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setConfirm(p.id)}
                        aria-label={`Unfriend ${p.name}`}
                        className="press grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-faint"
                      >
                        <UserMinus size={16} />
                      </button>
                      <button
                        onClick={() => message(p.id)}
                        disabled={opening !== null}
                        aria-label={`Message ${p.name}`}
                        className="press flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-mint-soft px-3.5 text-[13.5px] font-semibold text-mint-deep disabled:opacity-70"
                      >
                        {opening === p.id ? <Loader2 size={15} className="animate-spin" /> : <MessageCircle size={15} />}
                        <span className={LABEL}>Message</span>
                      </button>
                    </>
                  )}
                </Row>
              ))
            )}
          </Section>

          {data.outgoing.length > 0 && (
            <Section title="Sent" count={data.outgoing.length}>
              {data.outgoing.map((p) => (
                <Row key={p.id} p={p} sub={`Waiting · ${p.neighborhood}`}>
                  <button onClick={() => act(p, "cancel")} className="press h-10 shrink-0 rounded-full bg-surface-2 px-3.5 text-[13px] font-semibold text-ink-soft">
                    Cancel
                  </button>
                </Row>
              ))}
            </Section>
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, count, tone, children }: { title: string; count: number; tone?: boolean; children: React.ReactNode }) {
  return (
    <section className={`mt-6 ${tone ? "rounded-[28px] bg-mint-soft p-3" : ""}`}>
      <h2 className={`flex items-baseline gap-2 px-1 pb-3 font-display text-[20px] font-semibold ${tone ? "text-mint-deep" : "text-ink"}`}>
        {title} <span className="tnum text-[14px] font-medium text-ink-faint">{count}</span>
      </h2>
      <ul className="stagger space-y-2">{children}</ul>
    </section>
  );
}

function Row({ p, sub, children }: { p: { id: string; name: string; photo: string }; sub: string; children: React.ReactNode }) {
  return (
    <li className="@container flex items-center gap-2 rounded-3xl bg-surface p-2.5" style={{ boxShadow: "var(--shadow-card)" }}>
      <Link href={`/meet/people/${p.id}`} className="flex min-w-0 flex-1 items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.photo} alt="" loading="lazy" className="size-11 shrink-0 rounded-full object-cover" />
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold text-ink">{p.name}</span>
          <span className="block truncate text-[12.5px] text-ink-soft">{sub}</span>
        </span>
      </Link>
      {children}
    </li>
  );
}

/** Button text hides when a row is too narrow to also show the name; the icon and aria-label stay. */
const LABEL = "hidden @[19rem]:inline";

const TABS = ["friends", "following", "followers"] as const;
type Tab = (typeof TABS)[number];
const MEANS: Record<Tab, string> = {
  friends: "You both said yes. You can chat freely and see each other's stories.",
  following: "You see their posts. They don't have to follow you back.",
  followers: "They see your posts. You don't have to follow them back.",
};
const NAME: Record<Tab, string> = { friends: "Friends", following: "Following", followers: "Followers" };

export default function YourPeople() {
  return (
    <Suspense fallback={null}>
      <People />
    </Suspense>
  );
}

/** Everyone you're connected to, in one place: friends, people you follow, people who follow you. */
function People() {
  const router = useRouter();
  const asked = useSearchParams().get("tab") as Tab | null;
  const [tab, setTab] = useState<Tab>(asked && TABS.includes(asked) ? asked : "friends");
  const [friends, setFriends] = useState<number | null>(null);
  const [data, setData] = useState<Follows | null>(null);
  const [failed, setFailed] = useState(false);
  const onCount = useCallback((n: number) => setFriends(n), []);

  useEffect(() => {
    fetch("/api/meet/follow")
      .then((r) => r.json())
      .then((d) => (Array.isArray(d.following) ? setData(d) : setFailed(true)))
      .catch(() => setFailed(true));
  }, []);

  const n = { friends, following: data?.following.length ?? null, followers: data?.followers.length ?? null };
  return (
    <div className="px-4 pb-8 pt-2">
      <button onClick={() => router.back()} aria-label="Back" className="press mb-3 grid size-10 place-items-center rounded-full bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-card)" }}>
        <ArrowLeft size={18} />
      </button>
      <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight text-ink">Your people</h1>
      <div role="tablist" aria-label="Your people" className="mt-4 flex rounded-full bg-surface-2 p-1">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => { haptic("tick"); setTab(t); history.replaceState(null, "", `?tab=${t}`); }}
            className={`press flex-1 rounded-full py-2 text-[13.5px] font-semibold transition-colors ${tab === t ? "bg-surface text-ink shadow-sm" : "text-ink-soft"}`}>
            {NAME[t]} {n[t] != null && <span className="tnum font-medium text-ink-soft">{n[t]}</span>}
            {t === "followers" && !!data?.requests.length && <span aria-label="New requests" className="ml-1 inline-block size-2 rounded-full bg-rose align-middle" />}
          </button>
        ))}
      </div>
      <p className="mt-3 px-1 text-[13.5px] leading-snug text-ink-soft">{MEANS[tab]}</p>
      <div role="tabpanel" hidden={tab !== "friends"}><FriendsTab onCount={onCount} /></div>
      {tab !== "friends" &&
        (failed ? <p className="mt-8 text-center text-[14px] text-ink-soft">Couldn&apos;t load this list. Go back and try again.</p>
        : !data ? <Skeleton className="mt-6 h-[72px] w-full rounded-3xl!" />
        : <FollowTab key={tab} tab={tab} data={data} setData={setData} />)}
    </div>
  );
}

type Followed = { id: string; name: string; neighborhood: string; photo: string; follow: FollowStatus };
type Follows = { following: Followed[]; followers: Followed[]; requests: Followed[] };

function FollowTab({ tab, data, setData }: { tab: "following" | "followers"; data: Follows; setData: React.Dispatch<React.SetStateAction<Follows | null>> }) {
  const [msg, oops] = useOops();
  // someone you just unfollowed stays in view until you leave the tab, so a slip is one tap to undo
  const [shown] = useState(data[tab]);
  const [gone, setGone] = useState<string[]>([]);
  const status = (p: Followed) => data.following.find((x) => x.id === p.id)?.follow ?? "none";
  const setFollow = (p: Followed, s: FollowStatus) => setData((d) => d && { ...d, following: [...(s === "none" ? [] : [{ ...p, follow: s }]), ...d.following.filter((x) => x.id !== p.id)] });

  async function answer(p: Followed, action: "accept" | "decline" | "remove") {
    haptic("tick");
    try {
      await followAction(p.id, action);
      setData((d) => d && { ...d, requests: d.requests.filter((x) => x.id !== p.id), followers: action === "accept" ? [p, ...d.followers] : d.followers.filter((x) => x.id !== p.id) });
      if (action === "remove") setGone((g) => [...g, p.id]);
    } catch (e) {
      oops((e as Error).message);
    }
  }
  const list = tab === "following" ? shown : data.followers.filter((p) => !gone.includes(p.id));
  return (
    <div role="tabpanel">
      <Oops msg={msg} />
      {tab === "followers" && data.requests.length > 0 && (
        <Section title="Want to follow you" count={data.requests.length} tone>
          {data.requests.map((p) => (
            <Row key={p.id} p={p} sub={p.neighborhood}>
              <button onClick={() => answer(p, "decline")} aria-label={`Decline ${p.name}`} className="press grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-soft"><X size={17} /></button>
              <button onClick={() => answer(p, "accept")} className="press h-10 shrink-0 rounded-full bg-mint px-4 text-[13.5px] font-semibold text-white">Allow</button>
            </Row>
          ))}
        </Section>
      )}
      {list.length === 0 ? (
        <p className="mx-auto mt-10 max-w-[30ch] text-center text-[14.5px] text-ink-soft">
          {tab === "following" ? <>You aren&apos;t following anyone yet. Tap someone&apos;s name on Home or <Link href="/meet/nearby?tab=people" className="font-semibold text-mint-deep">in Nearby</Link> to see their profile.</> : "Nobody follows you yet. Post something, or join a plan, and people will find you."}
        </p>
      ) : (
        <ul className="mt-5 space-y-2">
          {list.map((p) => (
            <Row key={p.id} p={p} sub={p.neighborhood}>
              {tab === "followers" && <button onClick={() => answer(p, "remove")} aria-label={`Remove ${p.name} from your followers`} className="press grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-soft"><X size={16} /></button>}
              <FollowButton id={p.id} name={p.name} status={status(p)} onChange={(s) => setFollow(p, s)} onError={oops} />
            </Row>
          ))}
        </ul>
      )}
    </div>
  );
}
