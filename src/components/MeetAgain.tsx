"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarHeart, Check, Loader2, Lock, MessageCircle } from "lucide-react";
import { STAGES } from "@/lib/again";
import { haptic } from "@/lib/haptics";

type Face = { id: string; name: string; photo: string };
type Mine = { picks: string[]; times: string[]; company: boolean };
export type Again = {
  tableId: string; evening: number; closesAt: string; people: Face[]; times: string[]; woman: boolean; state: "ask" | "waiting" | "done"; mine: Mine | null;
  result: { plan: { id: string; startAt: string; venue: string; ids: string[] } | null; friends: Face[] } | null;
};

const at = (iso: string, long = false) => new Date(iso).toLocaleString("en-IN", { weekday: long ? "long" : "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).replace(":00", "").replace(/\bam\b/i, "am").replace(/\bpm\b/i, "pm");
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const names = (x: Face[]) => (x.length < 2 ? (x[0]?.name ?? "") : `${x.slice(0, -1).map((p) => p.name).join(", ")} and ${x[x.length - 1].name}`);
const card = "rounded-[28px] border border-line bg-surface p-5";

/** Three evenings, from strangers to regulars: where this table is now. */
export function Journey({ evening }: { evening: number }) {
  const n = Math.min(evening, STAGES.length);
  return (
    <ol aria-label="Three evenings" className="grid grid-cols-3 gap-1.5">
      {STAGES.map((s, i) => (
        <li key={s} aria-current={i + 1 === n ? "step" : undefined}>
          <span className={`block h-1.5 rounded-full ${i < n ? "bg-mint" : "bg-line-strong"}`} />
          <span className={`mt-1.5 block text-[12.5px] ${i < n ? "font-semibold text-ink" : "text-ink-soft"}`}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

/** After an evening: say privately who you'd see again, then what came of it. */
export function MeetAgain({ again, preview, onDone }: { again: Again; preview: boolean; onDone: () => void }) {
  const [editing, setEditing] = useState(false);
  const [shown, setShown] = useState<Again["result"]>(null); // the preview's made-up outcome; nothing is sent
  const [sent, setSent] = useState<Mine | null>(null);
  const result = shown ?? again.result;
  const mine = sent ?? again.mine;

  if (result) return <Result again={again} result={result} />;
  if (mine && !editing)
    return (
      <section className={card}>
        <Journey evening={again.evening} />
        <h2 className="mt-5 font-display text-[22px] font-semibold leading-snug text-ink">Kept between you and Spot</h2>
        <p className="mt-1 text-[14px] leading-snug text-ink-soft">
          {mine.picks.length ? `You'd see ${names(again.people.filter((p) => mine.picks.includes(p.id)))} again. If they feel the same, you'll hear by ${at(again.closesAt, true)}.` : `You didn't pick anyone, and nobody will be told. You can still change it until ${at(again.closesAt, true)}.`}
        </p>
        <button onClick={() => setEditing(true)} className="press mt-4 h-11 w-full rounded-full bg-surface-2 text-[14px] font-semibold text-ink">Change my picks</button>
      </section>
    );
  return <Ask again={again} was={mine} preview={preview} onSent={(m) => { setEditing(false); setSent(m); if (preview) setShown(m.picks.length >= 2 && m.times.length ? { plan: { id: "", startAt: m.times[0], venue: "", ids: m.picks }, friends: again.people.filter((p) => m.picks.includes(p.id)) } : { plan: null, friends: again.people.filter((p) => m.picks.includes(p.id)) }); else onDone(); }} />;
}

function Ask({ again, was, preview, onSent }: { again: Again; was: Mine | null; preview: boolean; onSent: (m: Mine) => void }) {
  const [picks, setPicks] = useState<string[]>(was?.picks ?? []);
  const [times, setTimes] = useState<string[]>(was?.times ?? []);
  const [company, setCompany] = useState(was?.company ?? true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const flip = (l: string[], x: string) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);

  async function send(m: Mine) {
    if (preview) return onSent(m);
    setBusy(true);
    setErr("");
    const r = await fetch("/api/meet/table/again", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tableId: again.tableId, ...m }) }).catch(() => null);
    setBusy(false);
    if (r?.ok) {
      haptic("success");
      return onSent(m);
    }
    haptic("warning");
    setErr((await r?.json().catch(() => null))?.error ?? "That didn't go through. Try again.");
  }

  return (
    <section className={card}>
      <Journey evening={again.evening} />
      <h2 className="mt-5 font-display text-[25px] font-semibold leading-tight text-ink">Who would you see again?</h2>
      <p className="mt-1.5 flex items-start gap-1.5 text-[14px] leading-snug text-ink-soft"><Lock size={15} className="mt-0.5 shrink-0" /> Only you see your picks. Someone finds out only if they picked you too.</p>
      <ul className="mt-5 grid grid-cols-3 gap-x-2 gap-y-4">
        {again.people.map((p) => {
          const on = picks.includes(p.id);
          return (
            <li key={p.id}>
              <button aria-pressed={on} aria-label={p.name} onClick={() => { haptic("tick"); setPicks(flip(picks, p.id)); }} className="press block w-full text-center">
                <span className="relative mx-auto block size-[84px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.photo} alt="" className={`size-full rounded-full object-cover ring-offset-[3px] ring-offset-surface transition-shadow ${on ? "ring-[3px] ring-mint" : ""}`} />
                  {on && <span className="pop-in absolute -bottom-0.5 -right-0.5 grid size-7 place-items-center rounded-full bg-mint text-white ring-[3px] ring-surface"><Check size={14} strokeWidth={3} /></span>}
                </span>
                <span className="mt-2 block truncate text-[14.5px] font-semibold text-ink">{p.name}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {picks.length > 0 && (
        <div className="rise mt-6 border-t border-line pt-5">
          <h3 className="text-[15px] font-semibold text-ink">When could you make it?</h3>
          <p className="mt-0.5 text-[13px] text-ink-soft">Tick every time that works. If three or more of you match, we&apos;ll set it up.</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {again.times.map((t) => {
              const on = times.includes(t);
              return (
                <button key={t} aria-pressed={on} onClick={() => { haptic("tick"); setTimes(flip(times, t)); }} className={`press rounded-2xl border px-1 py-2.5 text-center ${on ? "border-mint bg-mint-soft" : "border-line-strong"}`}>
                  <span className={`block text-[14px] font-semibold ${on ? "text-mint-deep" : "text-ink"}`}>{at(t)}</span>
                  <span className="block text-[12.5px] text-ink-soft">{day(t)}</span>
                </button>
              );
            })}
          </div>
          {again.woman && (
            <button role="switch" aria-checked={company} onClick={() => { haptic("tick"); setCompany(!company); }} className="press mt-4 flex w-full items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-left">
              <span className="flex-1 text-[14px] font-medium leading-snug text-ink">Only if another woman is coming</span>
              <span className={`flex h-[28px] w-[46px] shrink-0 rounded-full p-[2px] transition-colors ${company ? "justify-end bg-mint" : "justify-start bg-line-strong"}`}><span className="size-6 rounded-full bg-white" /></span>
            </button>
          )}
          <p className="mt-4 text-[13px] leading-snug text-ink-soft">Anyone who picks you back becomes your friend on Spot, so you can write to each other.</p>
        </div>
      )}

      {err && <p role="alert" className="mt-3 text-[13.5px] font-semibold text-rose">{err}</p>}
      <button onClick={() => send({ picks, times, company })} disabled={busy || !picks.length} className="press mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-mint font-semibold text-white disabled:opacity-40" style={{ boxShadow: "var(--shadow-mint)" }}>
        {busy && <Loader2 size={17} className="animate-spin" />} {picks.length && !times.length ? "Save, but I'm busy this week" : "Save my picks"}
      </button>
      <button onClick={() => send({ picks: [], times: [], company })} disabled={busy} className="press mt-1 h-11 w-full text-[14px] font-semibold text-ink-soft">Nobody this time</button>
    </section>
  );
}

function Result({ again, result }: { again: Again; result: NonNullable<Again["result"]> }) {
  const { plan, friends } = result;
  const coming = plan ? again.people.filter((p) => plan.ids.includes(p.id)) : [];
  const others = friends.filter((p) => !coming.some((c) => c.id === p.id));
  return (
    <section className={card}>
      <Journey evening={plan ? again.evening + 1 : again.evening} />
      {plan ? (
        <div className="pop-in mt-5">
          <h2 className="font-display text-[26px] font-semibold leading-tight text-ink">You all picked each other</h2>
          <div className="mt-4 flex -space-x-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {coming.map((p) => <img key={p.id} src={p.photo} alt="" className="size-14 rounded-full object-cover ring-[3px] ring-surface" />)}
          </div>
          <p className="mt-3 flex items-start gap-2 text-[15px] leading-snug text-ink"><CalendarHeart size={18} className="mt-0.5 shrink-0 text-mint-deep" /><span><b className="font-semibold">{at(plan.startAt, true)}</b>{plan.venue && `, ${plan.venue}`}<span className="block text-ink-soft">You, {names(coming)}</span></span></p>
          {plan.id ? <Link href={`/meet/plans/${plan.id}`} className="press mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-mint text-[15px] font-semibold text-white"><MessageCircle size={17} /> Open plan and chat</Link> : <p className="mt-4 text-center text-[13px] text-ink-soft">This is a preview. For real, the plan and its chat open here.</p>}
        </div>
      ) : others.length ? (
        <h2 className="pop-in mt-5 font-display text-[24px] font-semibold leading-tight text-ink">{others.length === 1 ? `${others[0].name} wants to see you again too` : "They want to see you again too"}</h2>
      ) : (
        <>
          <h2 className="mt-5 font-display text-[22px] font-semibold leading-snug text-ink">This table has said its goodbyes</h2>
          <p className="mt-1 text-[14px] leading-snug text-ink-soft">Picks have closed, and they&apos;re deleted. There&apos;s a new table every Saturday.</p>
        </>
      )}
      {others.length > 0 && (
        <ul className={`${plan ? "mt-5 border-t border-line pt-4" : "mt-4"} space-y-3`}>
          {others.map((p) => (
            <li key={p.id} className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.photo} alt="" className="size-11 rounded-full object-cover" />
              <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold text-ink">{p.name}</span><span className="block text-[13px] text-ink-soft">You&apos;re friends on Spot now</span></span>
              <Link href={`/meet/people/${p.id}`} className="press flex h-10 items-center rounded-full bg-surface-2 px-4 text-[13.5px] font-semibold text-ink">Say hi</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
