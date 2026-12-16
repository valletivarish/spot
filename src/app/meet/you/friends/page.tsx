"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, MessageCircle, UserMinus, Users, X } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import { FriendButton, friendAction } from "@/components/FriendButton";
import { haptic } from "@/lib/haptics";
import type { FriendStatus } from "@/lib/friends";
import { Oops, useOops } from "../../plans/oops";

type Person = { id: string; name: string; neighborhood: string; photo: string; status: FriendStatus; mutual: number; since: string };
type Data = { friends: Person[]; incoming: Person[]; outgoing: Person[] };

export default function Friends() {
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

  return (
    <div className="px-4 pt-2 pb-8">
      <Oops msg={msg} />
      <button
        onClick={() => router.back()}
        aria-label="Back"
        className="press mb-3 grid size-10 place-items-center rounded-full bg-surface text-ink-soft"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <ArrowLeft size={18} />
      </button>
      <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight text-ink">Friends</h1>
      <p className="mt-2 text-[14px] text-ink-soft">
        {data ? (count ? `${count} ${count === 1 ? "friend" : "friends"}` : "People you add show up here") : " "}
      </p>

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

function Row({ p, sub, children }: { p: Person; sub: string; children: React.ReactNode }) {
  return (
    <li className="@container flex items-center gap-2 rounded-3xl bg-surface p-2.5" style={{ boxShadow: "var(--shadow-card)" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.photo} alt="" loading="lazy" className="size-11 shrink-0 rounded-full object-cover" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-ink">{p.name}</p>
        <p className="truncate text-[12.5px] text-ink-soft">{sub}</p>
      </div>
      {children}
    </li>
  );
}

/** Button text hides when a row is too narrow to also show the name; the icon and aria-label stay. */
const LABEL = "hidden @[19rem]:inline";
