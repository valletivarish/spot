"use client";

import { smallCover } from "@/lib/covers";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Loader2, Search, UsersRound, X } from "lucide-react";
import { FriendButton } from "@/components/FriendButton";
import { WhenChip } from "@/components/ui";
import type { FriendStatus } from "@/lib/friends";
import { clearRecent, parseRecent, recentStore, saveRecent } from "@/lib/search";

type Plan = { id: string; title: string; category: string; startAt: string; durationMins: number; venueName: string; neighborhood: string; going: number; imIn: boolean; cover: string };
type Group = { id: string; name: string; category: string; neighborhood: string; memberCount: number; joined: boolean; cover: string };
type Person = { id: string; name: string; neighborhood: string; photo: string; friend: FriendStatus; mutual: number };
type Results = { q: string; plans: Plan[]; groups: Group[]; people: Person[] };

// Starting points when the box is empty: things people actually do together in Indian cities.
const IDEAS = ["Box cricket", "Badminton", "Running", "Board games", "Trek", "Gachibowli", "Banjara Hills", "Charminar"];

export default function SearchPage() {
  const router = useRouter();
  const box = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Results | null>(null);
  const [busy, setBusy] = useState(false);
  const rawRecent = useSyncExternalStore(recentStore.subscribe, recentStore.snapshot, recentStore.server);
  const recent = useMemo(() => parseRecent(rawRecent), [rawRecent]);
  const [err, setErr] = useState("");

  // ask as you type, a beat after the last key; a newer query wins over a slower older one
  useEffect(() => {
    const t = q.trim();
    if (t.length < 2) return;
    const ctl = new AbortController();
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await fetch(`/api/meet/search?q=${encodeURIComponent(t)}`, { signal: ctl.signal });
        if (!r.ok) throw new Error();
        setRes(await r.json());
        setErr("");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setErr("Couldn't search. Check your connection.");
      } finally {
        if (!ctl.signal.aborted) setBusy(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [q]);

  const typed = q.trim().length >= 2;
  const shown = typed && res && res.q === q.trim() ? res : null;
  const empty = shown && !shown.plans.length && !shown.groups.length && !shown.people.length;
  const remember = () => saveRecent(q);

  return (
    <div className="px-4 pt-1">
      <h1 className="sr-only">Search</h1>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          remember();
          box.current?.blur();
        }}
        className="flex items-center gap-2"
      >
        <button type="button" onClick={() => router.back()} aria-label="Back" className="press grid size-10 shrink-0 place-items-center rounded-full text-ink-soft">
          <ArrowLeft size={20} />
        </button>
        <label className="flex h-11 flex-1 items-center gap-2 rounded-full bg-surface px-4" style={{ boxShadow: "var(--shadow-card)" }}>
          {busy ? <Loader2 size={17} className="shrink-0 animate-spin text-ink-faint" /> : <Search size={17} className="shrink-0 text-ink-faint" />}
          <input
            ref={box}
            autoFocus
            type="search"
            enterKeyHint="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Plans, groups, people, places"
            aria-label="Search Spot"
            className="min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-faint [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button type="button" onClick={() => (setQ(""), box.current?.focus())} aria-label="Clear" className="press -mr-1 grid size-7 place-items-center rounded-full bg-surface-2 text-ink-soft">
              <X size={14} />
            </button>
          )}
        </label>
      </form>

      {err && <p role="alert" className="mt-4 rounded-2xl bg-rose-soft px-4 py-3 text-[13px] text-rose">{err}</p>}

      {!typed && (
        <div className="mt-6 space-y-7">
          {recent.length > 0 && (
            <section aria-label="Recent searches">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[13px] font-semibold text-ink-soft">Recent</h2>
                <button onClick={clearRecent} className="press text-[13px] font-semibold text-mint-deep">
                  Clear
                </button>
              </div>
              <ul className="mt-1">
                {recent.map((r) => (
                  <li key={r}>
                    <button onClick={() => setQ(r)} className="press flex w-full items-center gap-3 rounded-xl px-1 py-2.5 text-left text-[15px] text-ink">
                      <Clock size={16} className="text-ink-faint" /> {r}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-label="Ideas">
            <h2 className="px-1 text-[13px] font-semibold text-ink-soft">Try</h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {IDEAS.map((i) => (
                <button key={i} onClick={() => setQ(i)} className="press rounded-full bg-surface px-3.5 py-2 text-[13.5px] font-medium text-ink" style={{ boxShadow: "var(--shadow-card)" }}>
                  {i}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {typed && !shown && !err && (
        <div role="status" aria-label="Searching" className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-surface-2" />
          ))}
        </div>
      )}

      {empty && (
        <div className="mt-14 text-center">
          <p className="font-display text-[20px] font-semibold text-ink">Nothing for “{shown.q}”</p>
          <p className="mx-auto mt-1.5 max-w-[260px] text-[14px] text-ink-soft">Try an activity or an area, or start the plan yourself.</p>
          <Link href="/meet/create" className="press mt-5 inline-flex h-10 items-center rounded-full bg-mint px-5 text-[14px] font-semibold text-white">
            Start a plan
          </Link>
        </div>
      )}

      {shown && !empty && (
        <div className="mt-5 space-y-7 pb-6" onClick={remember}>
          {shown.plans.length > 0 && (
            <Section title="Plans" n={shown.plans.length}>
              {shown.plans.map((p) => (
                <Link key={p.id} href={`/meet/plans/${p.id}`} className="press flex items-center gap-3 rounded-2xl bg-surface p-2.5" style={{ boxShadow: "var(--shadow-card)" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img loading="lazy" decoding="async" src={smallCover(p.cover)} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-ink">{p.title}</span>
                    <span className="block truncate text-[12.5px] text-ink-soft">{[p.venueName || p.neighborhood, p.going ? `${p.going} going` : ""].filter(Boolean).join(" · ")}</span>
                    <span className="mt-1 flex items-center gap-1.5">
                      <WhenChip start={p.startAt} durationMins={p.durationMins} className="!px-2 !py-0.5 !text-[11px]" />
                      {p.imIn && <span className="text-[11.5px] font-semibold text-mint-deep">You&rsquo;re in</span>}
                    </span>
                  </span>
                </Link>
              ))}
            </Section>
          )}
          {shown.groups.length > 0 && (
            <Section title="Groups" n={shown.groups.length}>
              {shown.groups.map((g) => (
                <Link key={g.id} href={`/meet/groups/${g.id}`} className="press flex items-center gap-3 rounded-2xl bg-surface p-2.5" style={{ boxShadow: "var(--shadow-card)" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img loading="lazy" decoding="async" src={smallCover(g.cover)} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-ink">{g.name}</span>
                    <span className="flex items-center gap-1 text-[12.5px] text-ink-soft">
                      <UsersRound size={12} /> {g.memberCount} members{g.neighborhood && ` · ${g.neighborhood}`}
                    </span>
                  </span>
                  {g.joined && <span className="rounded-full bg-mint-soft px-2.5 py-1 text-[11.5px] font-semibold text-mint-deep">Joined</span>}
                </Link>
              ))}
            </Section>
          )}
          {shown.people.length > 0 && (
            <Section title="People" n={shown.people.length}>
              {shown.people.map((p) => (
                <PersonRow key={p.id} p={p} onError={setErr} />
              ))}
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, n, children }: { title: string; n: number; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="px-1 pb-2.5 font-display text-[18px] font-semibold text-ink">
        {title} <span className="tnum text-[13px] font-medium text-ink-faint">{n}</span>
      </h2>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

function PersonRow({ p, onError }: { p: Person; onError: (m: string) => void }) {
  const [status, setStatus] = useState<FriendStatus>(p.friend);
  const sub = [p.mutual ? `${p.mutual} mutual` : "", p.neighborhood].filter(Boolean).join(" · ");
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-surface p-2.5" style={{ boxShadow: "var(--shadow-card)" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img loading="lazy" decoding="async" src={p.photo} alt="" className="size-12 shrink-0 rounded-full object-cover" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-ink">{p.name}</span>
        {sub && <span className="block truncate text-[12.5px] text-ink-soft">{sub}</span>}
      </span>
      <FriendButton targetId={p.id} name={p.name} status={status} onChange={setStatus} onError={onError} />
    </div>
  );
}
