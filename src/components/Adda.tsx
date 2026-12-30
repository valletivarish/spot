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
        <span className="text-[#2b1a02]/75">{r ? "Today at the Adda" : a.answered ? `${a.answered} answered near you` : "Be the first near you"}</span>
      </div>
      <h2 className="px-5 pb-4 pt-1.5 font-display text-[25px] font-semibold leading-[1.12] text-balance">{q.text}</h2>
      {/* the tear line, with a notch bitten out of each side */}
      <div aria-hidden className="relative h-5">
        <span className="absolute -left-2.5 top-0 size-5 rounded-full bg-bg" />
        <span className="absolute -right-2.5 top-0 size-5 rounded-full bg-bg" />
        <span className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-[#2b1a02]/25" />
      </div>
      <div className="grid gap-2 px-4 pb-4 pt-2">
        {q.options.map((o, i) => {
          const pct = r?.total ? Math.round((r.counts[i] / r.total) * 100) : 0;
          const mine = a.myVote === i;
          return (
            <button
              key={o}
              onClick={() => onAnswer(i)}
              disabled={!!r || busy !== null}
              aria-label={r ? `${o}, ${pct} percent${mine ? ", your answer" : ""}` : o}
              className={`press relative flex min-h-12 items-center justify-between gap-3 overflow-hidden rounded-2xl px-4 py-2.5 text-left text-[15px] font-semibold leading-snug disabled:cursor-default ${r ? "bg-white/45" : "bg-white"} ${busy === i ? "opacity-70" : ""}`}
            >
              {r && <motion.span aria-hidden className={`absolute inset-0 origin-left ${mine ? "bg-white" : "bg-white/45"}`} initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: pct / 100 }} transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1], delay: i * 0.05 }} />}
              <span className="relative flex min-w-0 items-center gap-2">{mine && <Check size={16} strokeWidth={3} className="shrink-0" />}{o}</span>
              {r && <span className="tnum relative shrink-0 text-[13.5px]">{pct}%</span>}
            </button>
          );
        })}
        {err && <p role="alert" className="px-1 text-[13px] font-semibold text-[#8f1d1d]">{err}</p>}
        {r ? (
          <p className="px-1 pt-1 text-[12.5px] text-[#2b1a02]/80">
            <span className="tnum">{r.total}</span> {r.total === 1 ? "answer" : "answers"} {r.local ? "near you" : "across India"}. A new question comes at midnight.
          </p>
        ) : (
          <p className="px-1 pt-1 text-[12.5px] text-[#2b1a02]/80">People near you will see what you picked. That&apos;s how you find each other.</p>
        )}
        {compact && r && (
          <Link href="/meet/adda" className="press mt-1 flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#2b1a02] text-[14px] font-semibold text-white">
            See who&apos;s on your side <ArrowRight size={16} />
          </Link>
        )}
      </div>
    </section>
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
