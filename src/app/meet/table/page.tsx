"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, MapPin, MessageCircle, Send, ShieldCheck } from "lucide-react";
import { MeetAgain, type Again } from "@/components/MeetAgain";
import { PhotoEdit } from "@/components/PhotoEdit";
import { Skeleton } from "@/components/Skeleton";
import { TableRing } from "@/components/TableRing";
import { whatsappHref } from "@/lib/share";
import { haptic } from "@/lib/haptics";
import { RetryCard } from "@/components/RetryCard";

type Pref = "women" | "company" | "any";
type State = {
  available: boolean; city: string; phase: "open" | "drawn" | "revealed"; preview: boolean; dev: boolean; startsAt: string; question: string; count: number;
  clash: { id: string; label: string } | null;
  joined: { answer: string; pref: Pref } | null; woman: boolean; needsPhoto: boolean; called: boolean;
  table: { seats: number; womenOnly: boolean; clues: string[]; answers: string[]; people?: { id: string; name: string; photo: string }[]; venue?: { name: string; area: string } | null; planId?: string | null } | null;
  again?: Again | null;
  last?: { planId: string; question: string; said: { name: string; photo: string; answer: string }[] } | null;
};

const PREFS: { id: Pref; title: string; line: string }[] = [
  { id: "company", title: "Mixed, with another woman there", line: "You'll never be the only one" },
  { id: "women", title: "Women only", line: "If at least 3 women choose this" },
  { id: "any", title: "Any table", line: "Best chance of a seat" },
];
const card = "rounded-[28px] border border-line bg-surface p-5";

export default function SaturdayTable() {
  const router = useRouter();
  const [s, setS] = useState<State | null>(null);
  const [err, setErr] = useState("");
  const [answer, setAnswer] = useState("");
  const [pref, setPref] = useState<Pref>("company");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [look, setLook] = useState("");

  const load = useCallback(
    (preview = "") =>
      fetch(`/api/meet/table${preview ? `?preview=${preview}` : ""}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((d: State & { error?: string }) => {
          if (d.error) return setErr("Couldn't load the table. Try again.");
          setErr("");
          setS(d);
          setLook(preview);
          if (d.joined) {
            setAnswer(d.joined.answer);
            setPref(d.joined.pref);
          }
        })
        .catch(() => setErr("Couldn't load the table")),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  async function send(method: "POST" | "DELETE") {
    setBusy(true);
    setErr("");
    const r = await fetch("/api/meet/table", { method, headers: { "content-type": "application/json" }, ...(method === "POST" ? { body: JSON.stringify({ answer, pref }) } : {}) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (r?.ok) {
      haptic(method === "POST" ? "success" : "tap");
      setEditing(false);
      if (method === "DELETE") setAnswer("");
      await load();
    } else {
      haptic("warning");
      setErr(d?.error ?? "That didn't go through. Try again.");
    }
    setBusy(false);
  }

  if (!s)
    return (
      <div className="space-y-4 px-4 pt-3" role="status" aria-label="Loading">
        {err ? <RetryCard title="Couldn't load the table" className="mx-0 mt-10" onRetry={() => { setErr(""); load(); }} /> : <><Skeleton className="h-72 w-full rounded-[28px]" /><Skeleton className="h-40 w-full rounded-[28px]" /></>}
      </div>
    );

  const t = s.table;
  const head: [string, string] = s.again && s.again.state !== "done"
    ? s.again.evening === 1 ? ["One evening down", "Strangers become friends by meeting again"] : [`${s.again.evening === 2 ? "Two" : "Three"} evenings together`, s.again.evening === 2 ? "One more, and you're regulars" : "You're regulars now"]
    : !s.available
    ? ["Where are you?", "Turn on your location to join the table in your city."]
    : t?.people
      ? ["Here's your table", "Saturday, 5 to 7 pm"]
      : t
        ? [`${t.seats} of you, one table`, "Names and the place come Saturday at 10 am"]
        : s.phase !== "open"
          ? s.called
            ? ["Your table is off this week", "Too many people dropped out. The next one opens Saturday evening."]
            : s.joined
              ? ["No seat this time", "We'd rather seat you well than just anywhere. The next one opens Saturday evening."]
              : ["This week's tables are set", "The next one opens Saturday evening."]
          : s.joined && !editing
            ? ["You're in", "Clues about your table come Friday at 8 pm"]
            : ["Meet a table of strangers", "Say yes now. Find out who on Saturday morning."];

  return (
    <div className="space-y-4 px-4 pb-10 pt-3">
      <section className="relative overflow-hidden rounded-[32px] bg-hero px-5 pb-7 pt-5 text-center text-white">
        <button onClick={() => router.back()} aria-label="Back" className="press absolute left-4 top-4 z-10 grid size-10 place-items-center rounded-full bg-white/12"><ArrowLeft size={18} /></button>
        <p className="pb-6 pt-2 text-[13px] font-semibold text-white/65">The Saturday Table</p>
        <TableRing key={s.phase + look} seats={s.again && s.again.state !== "done" ? s.again.people.length + 1 : (t?.seats ?? 5)} faces={(s.again && s.again.state !== "done" ? s.again.people : t?.people)?.map((p) => p.photo)} />
        <h1 className="mt-6 font-display text-[29px] font-semibold leading-tight">{head[0]}</h1>
        <p className="mt-1.5 text-[14.5px] text-white/75">{head[1]}</p>
      </section>

      {s.again && <MeetAgain key={look + s.again.tableId} again={s.again} preview={look === "after"} onDone={() => load()} />}

      {s.available && look !== "after" && s.phase === "open" && (!s.joined || editing) && (
        <>
          {!editing && (
            <ol className={`${card} space-y-3.5`}>
              {[
                ["By Friday, 8 pm", "Say yes and answer this week's question."],
                ["Friday night", "You're seated with 2 to 5 people you'd get on with. You see clues and their answers, no names."],
                ["Saturday, 10 am", "Find out who they are, and which cafe."],
                ["Saturday, 5 pm", "Meet. Guess who wrote what."],
                ["After that", "Privately say who you'd see again. When it's mutual, Spot sets up your second evening, then your third."],
              ].map(([a, b]) => (
                <li key={a}>
                  <span className="block text-[14.5px] font-semibold text-ink">{a}</span>
                  <span className="block text-[13.5px] leading-snug text-ink-soft">{b}</span>
                </li>
              ))}
            </ol>
          )}
          {s.clash ? (
            <section className={card}>
              <p className="font-display text-[20px] font-semibold leading-snug text-ink">You&apos;re busy that evening</p>
              <p className="mt-1 text-[14px] text-ink-soft">You&apos;re going to {s.clash.label}. Leave that plan if you&apos;d rather come to the table.</p>
              <Link href={`/meet/plans/${s.clash.id}`} className="press mt-4 flex h-12 items-center justify-center rounded-full bg-surface-2 text-[15px] font-semibold text-ink">Open that plan</Link>
            </section>
          ) : s.needsPhoto ? (
            <section className={`${card} flex items-center gap-4`}>
              <PhotoEdit photo="" name="" onChange={() => load()} />
              <p className="text-[13.5px] leading-snug text-ink-soft"><span className="block text-[16px] font-semibold text-ink">First, a photo of you</span>So your table can find you. They only see it on Saturday.</p>
            </section>
          ) : (
            <section className={card}>
              <label htmlFor="answer" className="block font-display text-[21px] font-semibold leading-snug text-ink">{s.question}</label>
              <textarea id="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} maxLength={90} rows={2} placeholder="One line. Your table sees it without your name"
                className="mt-3 w-full resize-none rounded-2xl border border-line-strong bg-bg-2 px-4 py-3 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-mint" />
              {s.woman && (
                <div role="radiogroup" aria-label="Your table" className="mt-3 space-y-2">
                  {PREFS.map((p) => (
                    <button key={p.id} role="radio" aria-checked={pref === p.id} onClick={() => { haptic("tick"); setPref(p.id); }}
                      className={`press flex w-full flex-col rounded-2xl border px-4 py-2.5 text-left ${pref === p.id ? "border-mint bg-mint-soft" : "border-line-strong"}`}>
                      <span className="text-[14.5px] font-semibold text-ink">{p.title}</span>
                      <span className="text-[12.5px] text-ink-soft">{p.line}</span>
                    </button>
                  ))}
                </div>
              )}
              <button onClick={() => send("POST")} disabled={busy || answer.trim().length < 3} className="press mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-mint font-semibold text-white disabled:opacity-40" style={{ boxShadow: "var(--shadow-mint)" }}>
                {busy && <Loader2 size={17} className="animate-spin" />}
                {editing ? "Save" : "Count me in"}
              </button>
              <p className="mt-2.5 text-center text-[12.5px] text-ink-faint">{s.count === 0 ? `You'd be the first in ${s.city} this week` : `${s.count} ${s.count === 1 ? "person is" : "people are"} in from ${s.city} so far`}. {s.count < 3 && "It takes 3 to make a table. "}Change your mind any time before Saturday.</p>
            </section>
          )}
        </>
      )}

      {s.available && look !== "after" && s.phase === "open" && s.joined && !editing && (
        <section className={card}>
          <p className="text-[13px] text-ink-soft">{s.question}</p>
          <p className="mt-1 font-display text-[20px] font-semibold leading-snug text-ink">&ldquo;{s.joined.answer}&rdquo;</p>
          <p className="mt-3 text-[13.5px] text-ink-soft">{s.count} {s.count === 1 ? "person is" : "people are"} in from {s.city} so far. {s.count < 3 ? "It takes 3 to make a table, so bring someone curious." : "More people make for better tables."}</p>
          <a href={whatsappHref(`I said yes to a table of strangers this Saturday in ${s.city}. You find out who's there that morning. You should come too: ${typeof location === "undefined" ? "" : location.origin}/meet/table`)} target="_blank" rel="noreferrer"
            className="press mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-mint text-[15px] font-semibold text-white"><Send size={16} /> Invite someone curious</a>
          <div className="mt-2 flex gap-2">
            <button onClick={() => setEditing(true)} className="press h-11 flex-1 rounded-full bg-surface-2 text-[14px] font-semibold text-ink">Change answer</button>
            <button onClick={() => send("DELETE")} disabled={busy} className="press h-11 flex-1 rounded-full bg-surface-2 text-[14px] font-semibold text-ink-soft">Can&apos;t make it</button>
          </div>
        </section>
      )}

      {t?.people && (
        <section className={card}>
          <ul className="grid grid-cols-3 gap-3">
            {t.people.map((p) => (
              <li key={p.id} className="text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" decoding="async" src={p.photo} alt="" className="mx-auto size-20 rounded-full object-cover" />
                <span className="mt-1.5 block truncate text-[14.5px] font-semibold text-ink">{p.name}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-start gap-2 text-[14.5px] text-ink"><MapPin size={17} className="mt-0.5 shrink-0 text-mint-deep" />
            {t.venue ? <span><b className="font-semibold">{t.venue.name}</b>{t.venue.area && !t.venue.name.includes(t.venue.area) ? `, ${t.venue.area}` : ""}<span className="block text-[13px] text-ink-soft">Nothing is booked. First one there grabs a table.</span></span> : <span>Pick a place together in the chat</span>}
          </p>
          {t.planId ? (
            <Link href={`/meet/plans/${t.planId}`} className="press mt-4 flex h-12 items-center justify-center gap-2 rounded-full bg-mint text-[15px] font-semibold text-white"><MessageCircle size={17} /> Open plan and chat</Link>
          ) : (
            <p className="mt-4 text-center text-[13px] text-ink-faint">The plan and its chat open here on the day</p>
          )}
        </section>
      )}

      {t && (
        <>
          {!t.people && (
            <section className={card}>
              <h2 className="font-display text-[20px] font-semibold text-ink">Who&apos;s coming</h2>
              <ul className="mt-2 divide-y divide-line">
                {t.clues.map((c, i) => <li key={i} className="flex items-center gap-3 py-3 text-[15px] text-ink"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-mint-soft font-display font-semibold text-mint-deep">?</span>{c}</li>)}
              </ul>
            </section>
          )}
          <section className={card}>
            <h2 className="font-display text-[20px] font-semibold leading-snug text-ink">{s.question}</h2>
            <p className="mt-1 text-[13px] text-ink-soft">{t.people ? "Guess who wrote which. The answer's here after you meet." : "Someone at your table wrote each of these."}</p>
            <ul className="mt-3 space-y-2">
              {t.answers.map((a) => <li key={a} className="rounded-2xl bg-surface-2 px-4 py-3 text-[15px] text-ink">&ldquo;{a}&rdquo;</li>)}
            </ul>
          </section>
          {!t.people && !s.preview && <button onClick={() => send("DELETE")} disabled={busy} className="press h-11 w-full text-[14px] font-semibold text-ink-soft">I can&apos;t make it any more</button>}
        </>
      )}

      {s.last && s.last.said.length > 0 && (
        <section className={card}>
          <h2 className="font-display text-[20px] font-semibold text-ink">Last week, who said it</h2>
          <p className="mt-0.5 text-[13px] text-ink-soft">{s.last.question}</p>
          <ul className="mt-3 space-y-3">
            {s.last.said.map((x) => (
              <li key={x.name + x.answer} className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" decoding="async" src={x.photo} alt="" className="size-10 rounded-full object-cover" />
                <span className="text-[14px] leading-snug text-ink-soft"><b className="font-semibold text-ink">{x.name}</b>: {x.answer}</span>
              </li>
            ))}
          </ul>
          <Link href={`/meet/plans/${s.last.planId}`} className="mt-3 inline-block text-[14px] font-semibold text-mint-deep">See everyone from your table</Link>
        </section>
      )}

      {err && <p role="alert" className="text-center text-[14px] font-semibold text-rose">{err}</p>}
      {s.available && <p className="flex items-start gap-2 px-2 text-[12.5px] leading-snug text-ink-faint"><ShieldCheck size={15} className="mt-0.5 shrink-0" /> Always a public cafe, never late at night. People you&apos;ve blocked are never at your table.</p>}

      {s.dev && s.available && (
        <div className="rounded-2xl border border-dashed border-line-strong p-3 text-center text-[12.5px] text-ink-soft">
          Developer preview, hidden when live. Say yes first; nothing is saved.
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {[["", "Now"], ["drawn", "Friday night"], ["revealed", "Saturday"], ["after", "After"]].map(([id, l]) => <button key={l} onClick={() => load(id)} aria-pressed={look === id} className={`press h-9 rounded-full px-3 font-semibold ${look === id ? "bg-ink text-bg" : "bg-surface-2 text-ink"}`}>{l}</button>)}
          </div>
        </div>
      )}
    </div>
  );
}
