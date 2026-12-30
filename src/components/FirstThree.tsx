"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import { haptic } from "@/lib/haptics";
import type { Three } from "@/lib/firstThree";

/** Three questions a new match answers without seeing each other's. Both sets open together. */
export function FirstThree({ convoId, name, three, onChange }: { convoId: string; name: string; three: Three; onChange: (t: Three) => void }) {
  const reduce = useReducedMotion();
  const [mine, setMine] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const box = "rounded-[24px] border border-line-strong bg-surface p-5";

  async function send(answers: number[]) {
    setBusy(true);
    setErr("");
    const r = await fetch(`/api/chat/${convoId}/three`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok || !d?.three) {
      haptic("warning");
      return setErr("Couldn't save your answers.");
    }
    haptic("success");
    onChange(d.three);
  }
  function pick(o: number) {
    if (busy || mine.length >= 3) return;
    haptic("tick");
    const next = [...mine, o];
    setMine(next);
    if (next.length === 3) send(next);
  }

  if (three.mine && three.theirs) {
    const same = three.mine.filter((x, i) => x === three.theirs![i]).length;
    return (
      <section aria-label="Your three answers" className={box}>
        <h2 className="font-display text-[20px] font-semibold leading-tight text-ink">{same === 3 ? "Three out of three" : same === 0 ? "Not one the same. Good" : `${same} out of 3 the same`}</h2>
        <p className="mt-0.5 text-[13.5px] text-ink-soft">{same === 3 ? "Suspicious. Ask about it." : "Start with one you disagree on."}</p>
        <ul className="mt-3 divide-y divide-line">
          {three.questions.map((q, i) => (
            <motion.li key={q.q} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12, duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="py-2.5 text-[14.5px] leading-snug text-ink">
              <span className="block text-[13px] text-ink-soft">{q.q}</span>
              {three.mine![i] === three.theirs![i] ? (
                <span className="font-semibold"><Check size={14} strokeWidth={3} className="mr-1 inline text-rose" />Both: {q.options[three.mine![i]]}</span>
              ) : (
                <><span className="block"><span className="font-semibold">You:</span> {q.options[three.mine![i]]}</span><span className="block"><span className="font-semibold">{name}:</span> {q.options[three.theirs![i]]}</span></>
              )}
            </motion.li>
          ))}
        </ul>
      </section>
    );
  }
  if (three.mine)
    return (
      <section aria-label="Your three answers" className={box}>
        <h2 className="font-display text-[20px] font-semibold leading-tight text-ink">Your answers are in</h2>
        <p className="mt-1 text-[14px] leading-snug text-ink-soft">When {name} answers, you both see everything at once.</p>
      </section>
    );

  const at = Math.min(mine.length, 2);
  const q = three.questions[at];
  return (
    <section aria-label="Three questions" className={box}>
      <p className="text-[13px] font-semibold text-rose">{at === 0 ? (three.theyAnswered ? `${name} has answered. Your turn` : `Three quick ones for you and ${name}`) : <span className="tnum">{at + 1} of 3</span>}</p>
      <h2 className="mt-1 font-display text-[21px] font-semibold leading-tight text-ink text-balance">{q.q}</h2>
      <div className="mt-3 grid gap-2">
        {q.options.map((o, i) => (
          <button key={`${at}${o}`} onClick={() => pick(i)} disabled={busy || mine.length === 3} className="press min-h-12 rounded-2xl bg-rose-soft px-4 py-2.5 text-left text-[15px] font-semibold leading-snug text-ink disabled:opacity-60">{o}</button>
        ))}
      </div>
      {err ? (
        <p role="alert" className="mt-3 text-[13.5px] text-ink">{err} <button onClick={() => send(mine)} className="press font-semibold text-rose underline">Try again</button></p>
      ) : (
        <p className="mt-3 text-[13px] text-ink-soft">Neither of you sees the other&apos;s until you&apos;ve both answered.</p>
      )}
    </section>
  );
}
