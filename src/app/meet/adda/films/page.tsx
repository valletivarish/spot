"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Plus, X } from "lucide-react";
import { RetryCard } from "@/components/RetryCard";
import { CINEMAS, ERAS, FILMS, MAX_FILMS, MOODS, cinemaOf, cleanFilms, type CinemaId, type EraId, type Mood } from "@/lib/films";
import { haptic } from "@/lib/haptics";
import { Oops, errorOf, useOops } from "../../plans/oops";

const chip = (on: boolean) => `press min-h-10 shrink-0 rounded-full px-4 text-[13.5px] font-semibold transition-colors ${on ? "bg-ink text-bg" : "bg-surface-2 text-ink-soft"}`;

/** The shelf: pick up to five films you'd watch again. Saves as you tap. */
export default function FilmsPage() {
  const router = useRouter();
  const [mine, setMine] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [home, setHome] = useState<CinemaId>("hindi"); // whose films the daily question is about
  const [cinema, setCinema] = useState<CinemaId>("hindi");
  const [mood, setMood] = useState<Mood | "">("");
  const [era, setEra] = useState<EraId | "">("");
  const [own, setOwn] = useState("");
  const [msg, oops] = useOops();
  const loaded = useRef(false);
  const saving = useRef<Promise<unknown>>(Promise.resolve()); // one save after another, so the last tap wins

  const load = () =>
    fetch("/api/meet/adda")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (loaded.current) return; // a slower second answer must not undo what was just tapped
        loaded.current = true;
        setMine(d.films);
        setHome(d.cinema);
        setCinema(d.cinema);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  useEffect(() => void load(), []);

  function save(body: { films?: string[]; cinema?: CinemaId }, undo: () => void) {
    saving.current = saving.current.then(async () => {
      const r = await fetch("/api/meet/adda", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
      if (r?.ok) return;
      undo();
      oops(r ? await errorOf(r, "Couldn't save that. Try again.") : "Couldn't save that. Try again.");
    });
  }
  function change(films: string[]) {
    const was = mine!;
    setMine(films);
    save({ films }, () => setMine(was));
  }
  function toggle(title: string) {
    if (!mine) return;
    if (mine.includes(title)) {
      haptic("tick");
      return change(mine.filter((x) => x !== title));
    }
    if (mine.length >= MAX_FILMS) {
      haptic("warning");
      return oops(`${MAX_FILMS} is the most. Take one off first.`);
    }
    haptic("tap", "tap");
    change([...mine, title]);
  }
  function addOwn() {
    const next = cleanFilms([...(mine ?? []), own]);
    if ((mine?.length ?? 0) >= MAX_FILMS) return oops(`${MAX_FILMS} is the most. Take one off first.`);
    if (next.length === mine?.length) return oops(own.trim() ? "That one's already there" : "Type a film's name");
    haptic("tap", "tap");
    change(next);
    setOwn("");
  }
  function makeHome() {
    haptic("success");
    const was = home;
    setHome(cinema);
    save({ cinema }, () => setHome(was));
  }

  const span = ERAS.find((e) => e.id === era);
  const list = FILMS[cinema].filter((f) => (!mood || f.mood === mood) && (!span || (f.year >= span.from && f.year <= span.to))).sort((a, b) => a.year - b.year);

  return (
    <div className="pb-10 pt-3">
      <Oops msg={msg} />
      <div className="px-4">
        <button onClick={() => router.back()} aria-label="Back" className="press mb-3 grid size-10 place-items-center rounded-full bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-card)" }}><ArrowLeft size={18} /></button>
        <h1 className="font-display text-[32px] font-semibold leading-[1.05] text-ink text-balance">Which films would you watch again?</h1>
        <p className="mt-2 text-[14.5px] text-ink-soft">Pick up to {MAX_FILMS}. They show on your profile, and we point out people who&apos;d watch the same.</p>
      </div>
      {failed && !mine ? (
        <RetryCard title="Couldn't load your films" onRetry={() => { setFailed(false); load(); }} className="mx-4 mt-6" />
      ) : !mine ? (
        <div role="status" aria-label="Loading" className="skeleton mx-4 mt-6 h-72 rounded-[28px]" />
      ) : (
        <>
          {mine.length > 0 && (
            <ul aria-label="Your films" className="mt-4 flex flex-wrap gap-2 px-4">
              {mine.map((t) => (
                <li key={t} className="flex min-h-10 max-w-full items-center gap-1 rounded-full bg-marigold pl-4 text-[14px] font-semibold text-[#2b1a02]">
                  <span className="truncate">{t}</span>
                  <button onClick={() => toggle(t)} aria-label={`Remove ${t}`} className="press grid size-10 shrink-0 place-items-center rounded-full"><X size={16} /></button>
                </li>
              ))}
            </ul>
          )}

          <div className="no-bar mt-5 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label="Whose films">
            {[...CINEMAS].sort((a, b) => Number(b.id === home) - Number(a.id === home)).map((c) => (
              <button key={c.id} role="radio" aria-checked={cinema === c.id} onClick={() => { haptic("tick"); setCinema(c.id); }} className={chip(cinema === c.id)}>{c.label}</button>
            ))}
          </div>
          {cinema !== home && (
            <div className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-2xl bg-surface-2 py-2 pl-4 pr-2">
              <p className="text-[13.5px] text-ink-soft">Grew up on {cinemaOf(cinema).label} films?</p>
              <button onClick={makeHome} className="press h-10 shrink-0 rounded-full bg-surface px-4 text-[13.5px] font-semibold text-ink">Make these mine</button>
            </div>
          )}
          <div className="no-bar mt-3 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Mood">
            {MOODS.map((m) => <button key={m.id} aria-pressed={mood === m.id} onClick={() => { haptic("tick"); setMood(mood === m.id ? "" : m.id); }} className={chip(mood === m.id)}>{m.label}</button>)}
          </div>
          <div className="no-bar mt-2 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Years">
            {ERAS.map((e) => <button key={e.id} aria-pressed={era === e.id} onClick={() => { haptic("tick"); setEra(era === e.id ? "" : e.id); }} className={chip(era === e.id)}>{e.label}</button>)}
          </div>

          {list.length ? (
            <ul className="mt-4 divide-y divide-line px-4">
              {list.map((f) => {
                const on = mine.includes(f.title);
                return (
                  <li key={f.title}>
                    <button aria-pressed={on} onClick={() => toggle(f.title)} className="press flex min-h-[60px] w-full items-center gap-3 py-2 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[19px] font-semibold leading-tight text-ink">{f.title}</span>
                        <span className="tnum block text-[13px] text-ink-soft">{f.year}</span>
                      </span>
                      <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-full ${on ? "bg-mint text-white" : "bg-surface-2 text-ink-soft"}`}>{on ? <Check size={17} strokeWidth={3} /> : <Plus size={17} />}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-4 py-10 text-center text-[14.5px] text-ink-soft">None on our shelf for that. Add yours below.</p>
          )}

          <form onSubmit={(e) => { e.preventDefault(); addOwn(); }} className="mx-4 mt-5">
            <label htmlFor="own" className="text-[14px] font-semibold text-ink">Not here? Any film, any language</label>
            <div className="mt-2 flex gap-2">
              <input id="own" value={own} maxLength={60} onChange={(e) => setOwn(e.target.value)} placeholder="Type its name" className="h-12 min-w-0 flex-1 rounded-full border border-line-strong bg-bg-2 px-5 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-mint" />
              <button className="press h-12 shrink-0 rounded-full bg-mint px-5 text-[14.5px] font-semibold text-white">Add</button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
