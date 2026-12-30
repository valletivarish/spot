"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { haptic } from "@/lib/haptics";
import type { CinemaId } from "@/lib/films";

type Who = { id: string; name: string; photo: string; said: string };
export type AddaData = {
  question: { id: string; day: number; tag: string; text: string; options: string[]; plan: { cta: string; title: string; category: string } };
  smile: string;
  cinema: CinemaId;
  films: string[];
  answered: number;
  myVote: number | null;
  city: string;
  result: { counts: number[]; total: number; local: boolean; same: Who[]; other: Who[] } | null;
  rooms?: { id: string; slot: string; title: string; topic: string; live: number }[];
};

export const createHref = (p: { title: string; category: string }) => `/meet/create?${new URLSearchParams(p)}`;

/** Loads today's Adda and answers it. `data` is undefined while loading and null when it failed. */
export function useAdda(rooms = false) {
  const [data, setData] = useState<AddaData | null | undefined>(undefined);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const load = useCallback(
    () =>
      fetch(`/api/meet/adda${rooms ? "?rooms=1" : ""}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        // a slower answer from before you voted must not take your vote off the screen
        .then((d: AddaData) => setData((cur) => (cur && cur.myVote !== null && d.myVote === null && cur.question.id === d.question.id ? { ...cur, rooms: d.rooms ?? cur.rooms } : d)))
        .catch(() => setData((cur) => cur ?? null)),
    [rooms],
  );
  useEffect(() => void load(), [load]);

  async function answer(option: number) {
    if (!data || data.myVote !== null || busy !== null) return;
    haptic("tap", "tap");
    setBusy(option);
    setErr("");
    const r = await fetch("/api/meet/adda", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: data.question.id, option }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(null);
    if (r?.ok && d?.question) return setData((cur) => ({ ...d, rooms: cur?.rooms }));
    haptic("warning");
    setErr(typeof d?.error === "string" ? d.error : "Couldn't save that. Try again.");
    if (r?.status === 409) load(); // it turned midnight
  }
  return { data, err, busy, answer, load, setData };
}

/** The question itself, cut like a cinema ticket. Answers turn into the result in place. */
export function QuestionCard({ a, busy, err, onAnswer, compact = false }: { a: AddaData; busy: number | null; err: string; onAnswer: (i: number) => void; compact?: boolean }) {
  const reduce = useReducedMotion();
  const { question: q, result: r } = a;
  return (
    <section aria-label="Today's question" className="overflow-hidden rounded-[28px] bg-marigold text-[#2b1a02]">
      <div className="flex items-center justify-between gap-3 px-5 pt-4 text-[12.5px] font-semibold">
        <span>{q.tag}</span>
        <span className="text-[#2b1a02]/75">{r ? "You answered" : a.answered ? `${a.answered} answered near you` : "Be the first near you"}</span>
      </div>
      <h2 className="px-5 pb-4 pt-1.5 font-display text-[25px] font-semibold leading-[1.12] text-balance">{q.text}</h2>
      {/* the tear line, with a notch bitten out of each side */}
      <div aria-hidden className="relative h-5">
        <span className="absolute -left-2.5 top-0 size-5 rounded-full bg-bg" />
        <span className="absolute -right-2.5 top-0 size-5 rounded-full bg-bg" />
        <span className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-[#2b1a02]/25" />
      </div>
      {r ? (
        <div className="px-5 pb-5 pt-1">
          <ul className="grid gap-3">
            {q.options.map((o, i) => {
              const pct = r.total ? Math.round((r.counts[i] / r.total) * 100) : 0;
              const mine = a.myVote === i;
              return (
                <li key={o} aria-label={`${o}, ${pct} percent${mine ? ", your answer" : ""}`}>
                  <span className="flex items-center justify-between gap-3 text-[14.5px] font-semibold leading-snug">
                    <span className="flex min-w-0 items-center gap-1.5">{mine && <Check size={16} strokeWidth={3} className="shrink-0" />}{o}</span>
                    <span className="tnum shrink-0 text-[13px]">{pct}%</span>
                  </span>
                  <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-white/45">
                    <motion.span className={`block h-full origin-left rounded-full ${mine ? "bg-[#2b1a02]" : "bg-white"}`} initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: pct / 100 }} transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1], delay: i * 0.05 }} />
                  </span>
                </li>
              );
            })}
          </ul>
          {compact && <NextStep a={a} />}
          <p className="mt-3 text-[12.5px] text-[#2b1a02]/80">
            <span className="tnum">{r.total}</span> {r.total === 1 ? "answer" : "answers"} {r.local ? "near you" : "across India"}. New question at midnight.
          </p>
        </div>
      ) : (
        <div className="grid gap-2 px-4 pb-4 pt-2">
          <p className="px-1 pb-1 text-[13.5px] font-medium text-[#2b1a02]/85">Pick one to meet people near you who picked the same.</p>
          {q.options.map((o, i) => (
            <button key={o} onClick={() => onAnswer(i)} disabled={busy !== null} className={`press flex min-h-12 items-center rounded-2xl bg-white px-4 py-2.5 text-left text-[15px] font-semibold leading-snug disabled:cursor-default ${busy === i ? "opacity-70" : ""}`}>{o}</button>
          ))}
          {err && <p role="alert" className="px-1 text-[13px] font-semibold text-[#8f1d1d]">{err}</p>}
          <p className="px-1 pt-1 text-[12.5px] text-[#2b1a02]/80">They can see what you picked too.</p>
        </div>
      )}
    </section>
  );
}

/** What answering was for: the people who said the same, one tap away, and something to do with them. */
function NextStep({ a }: { a: AddaData }) {
  const { same, other } = a.result!;
  const alone = !same.length;
  const faces = (alone ? other : same).slice(0, 4);
  const { cta, title, category } = a.question.plan;
  return (
    <div className="mt-5 rounded-[22px] bg-white p-4">
      <h3 className="font-display text-[19px] font-semibold leading-tight">{!faces.length ? "You're the first one here" : alone ? "They'd argue with you" : "They said the same as you"}</h3>
      <p className="mt-0.5 text-[13.5px] leading-snug text-[#2b1a02]/80">{faces.length ? "Tap someone to say hi, or make a plan and invite everyone." : "People show up here as they answer. Make a plan while you wait."}</p>
      {faces.length > 0 && (
        <ul className="mt-3 grid grid-cols-4 gap-2">
          {faces.map((p) => (
            <li key={p.id}>
              <Link href={`/meet/people/${p.id}`} className="press block text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.photo} alt="" loading="lazy" className="mx-auto size-13 rounded-full object-cover" />
                <span className="mt-1 block truncate text-[13px] font-semibold">{p.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href={createHref({ title, category })} className="press mt-4 flex h-12 items-center justify-center gap-1.5 rounded-full bg-[#2b1a02] text-[15px] font-semibold text-white">{cta} <ArrowRight size={16} /></Link>
      <Link href="/meet/adda" className="press mt-1 flex h-10 items-center justify-center text-[13.5px] font-semibold">See everyone who answered</Link>
    </div>
  );
}

/** Adda on Home: answer right there, or step in. */
export function AddaCard() {
  const { data, err, busy, answer } = useAdda();
  if (data === null) return null;
  return (
    <section className="mt-9 px-4" aria-label="Adda">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 className="font-display text-[21px] font-semibold text-ink">Today at the Adda</h2>
        <Link href="/meet/adda" className="press -my-2 inline-flex min-h-10 items-center text-[13.5px] font-semibold text-mint-deep">Films, cricket, talk</Link>
      </div>
      {data ? <QuestionCard a={data} busy={busy} err={err} onAnswer={answer} compact /> : <div aria-hidden className="skeleton h-[392px] rounded-[28px]" />}
    </section>
  );
}
