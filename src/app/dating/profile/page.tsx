"use client";

import { useEffect, useRef, useState } from "react";
import { DatingPhotos } from "@/components/DatingPhotos";
import { DatingDetailsEditor } from "@/components/DatingDetailsEditor";
import type { DatingDetails } from "@/lib/datingProfile";
import { motion, useReducedMotion } from "framer-motion";
import { Loader2, BadgeCheck, MapPin, Check, Pencil, Plus, X } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";
import { haptic } from "@/lib/haptics";
import { PROMPT_GROUPS, MAX_PROMPTS } from "@/lib/dating";
import type { DatingPrompt } from "@/lib/types";

type Profile = {
  name: string;
  age: number;
  neighborhood: string;
  city: string;
  bio: string;
  seeking: "women" | "men" | "everyone";
  interests: string[];
  photo: string;
  datingPhoto: string;
  verified: boolean;
};

const SEEKING: { key: Profile["seeking"]; label: string }[] = [
  { key: "women", label: "Women" },
  { key: "men", label: "Men" },
  { key: "everyone", label: "Everyone" },
];

export default function DatingProfile() {
  const [p, setP] = useState<Profile | null>(null);
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState("");
  const [cardPhoto, setCardPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const reduce = useReducedMotion();
  const [prompts, setPrompts] = useState<DatingPrompt[]>([]);
  const [opener, setOpener] = useState("");
  const [savedOpener, setSavedOpener] = useState("");
  // the prompt being written: index into prompts, or -1 for a new one
  const [draft, setDraft] = useState<{ idx: number; q: string; a: string; own?: boolean } | null>(null);
  const [group, setGroup] = useState(0);
  const [details, setDetails] = useState<DatingDetails | null>(null);
  const [detailsSaved, setDetailsSaved] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedDetails = useRef<DatingDetails | null>(null); // what the server has, to go back to when a save fails
  const [err, setErr] = useState("");
  // prompts can only be changed once the saved ones are here: adding one before that would replace them all
  const [promptsState, setPromptsState] = useState<"loading" | "ok" | "failed">("loading");
  const [tries, setTries] = useState(0);
  const [savingDating, setSavingDating] = useState(false);

  // details save themselves a moment after the last change
  function changeDetails(d: DatingDetails) {
    setDetails(d);
    setDetailsSaved(false);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const r = await fetch("/api/dating/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ details: d }) }).catch(() => null);
      if (r?.ok) {
        savedDetails.current = d;
        setDetailsSaved(true);
        setErr("");
      } else {
        setDetails(savedDetails.current);
        setErr("Couldn't save your details. They're back to how they were.");
      }
    }, 700);
  }

  useEffect(() => {
    fetch("/api/dating/profile")
      .then((r) => {
        if (!r.ok) throw new Error("profile");
        return r.json();
      })
      .then((d) => {
        setPrompts(d.prompts ?? []);
        setDetails(d.details ?? {});
        savedDetails.current = d.details ?? {};
        setOpener(d.openingQuestion ?? "");
        setSavedOpener(d.openingQuestion ?? "");
        setPromptsState("ok");
      })
      .catch(() => setPromptsState("failed"));
  }, [tries]);

  // saves prompts or the opening question; on failure `undo` puts the old values back
  async function saveDating(body: { prompts?: DatingPrompt[]; openingQuestion?: string }, undo: () => void) {
    if (promptsState !== "ok" || savingDating) return;
    setSavingDating(true);
    setErr("");
    const r = await fetch("/api/dating/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setSavingDating(false);
    if (!r?.ok || !d || d.error) {
      undo();
      setErr(d?.error || (r ? "Couldn't save that. It's back to how it was." : "You're offline, so that wasn't saved."));
      return;
    }
    haptic("success");
    setPrompts(d.prompts);
    setOpener(d.openingQuestion);
    setSavedOpener(d.openingQuestion);
  }

  function commitDraft() {
    if (!draft || !draft.a.trim() || draft.q.trim().length < 3) return;
    const next = [...prompts];
    if (draft.idx < 0) next.push({ q: draft.q, a: draft.a });
    else next[draft.idx] = { q: draft.q, a: draft.a };
    const was = prompts;
    setPrompts(next);
    setDraft(null);
    saveDating({ prompts: next }, () => setPrompts(was));
  }

  useEffect(() => {
    fetch("/api/me/profile")
      .then((r) => {
        if (!r.ok) throw new Error("profile");
        return r.json();
      })
      .then((d) => {
        setP(d);
        setBio(d.bio ?? "");
      })
      .catch(() => setPromptsState((s) => (s === "ok" ? s : "failed")));
  }, [tries]);

  // true when the server took it; otherwise shows why and the caller puts the old value back
  async function patch(body: Record<string, unknown>) {
    setSaving(true);
    setErr("");
    try {
      const r = await fetch("/api/me/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (r.ok) return true;
      const d = await r.json().catch(() => null);
      setErr(d?.error || "Couldn't save that. It's back to how it was.");
    } catch {
      setErr("You're offline, so that wasn't saved.");
    } finally {
      setSaving(false);
    }
    return false;
  }

  if (!p && promptsState === "failed")
    return (
      <div className="px-8 pt-24 text-center">
        <h1 className="mb-2 font-display text-[34px] font-semibold leading-none text-ink">Your card</h1>
        <p className="text-[15px] text-ink-soft">Couldn&apos;t load your profile. Check your connection and try again.</p>
        <button onClick={() => { setPromptsState("loading"); setTries((n) => n + 1); }} className="press mt-5 h-11 rounded-full bg-rose px-6 text-[15px] font-semibold text-white">
          Try again
        </button>
      </div>
    );
  if (!p) {
    return (
      <div role="status" aria-label="Loading your profile">
        <div className="relative mx-4 mt-2 h-[52dvh]">
          <Skeleton className="absolute inset-0 rounded-[32px]!" />
          <div className="absolute inset-x-0 bottom-0 space-y-2.5 p-5">
            <Skeleton className="h-9 w-1/2 bg-surface!" />
            <Skeleton className="h-3.5 w-2/5 bg-surface!" />
          </div>
        </div>
        <div className="space-y-5 px-4 py-5">
          {[28, 20].map((h) => (
            <div key={h} className="space-y-3 rounded-3xl border border-line bg-surface p-4">
              <Skeleton className="h-3 w-24" />
              <Skeleton className={`w-full ${h === 28 ? "h-12" : "h-10 rounded-full!"}`} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="px-4 pt-2">
        <h1 className="pb-3 font-display text-[34px] font-semibold leading-none text-ink">Your card</h1>
        {err && (
          <p role="alert" className="mb-3 rounded-2xl border border-line bg-surface px-4 py-2.5 text-[13px] text-ink-soft">
            {err}
          </p>
        )}
        <div className="relative h-[52dvh] w-full overflow-hidden rounded-[32px] bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
          <motion.img
            src={cardPhoto ?? p.datingPhoto}
            alt={p.name}
            initial={reduce ? false : { scale: 1.06 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0707] via-[#0b0707]/40 via-30% to-transparent to-55%" />
          <span className="absolute left-4 top-4 rounded-full bg-black/35 px-3 py-1.5 text-[12px] font-semibold text-white shadow-[0_4px_14px_rgba(0,0,0,0.3)] ring-1 ring-white/20 backdrop-blur-md">How others see you</span>
          <div className="rise absolute inset-x-0 bottom-0 p-5">
            <div className="flex items-end gap-2.5">
              <h2 className="font-display text-[44px] font-normal leading-[0.9] text-white">{p.name.split(" ")[0]}</h2>
              <span className="tnum font-display text-[32px] font-normal leading-[0.9] text-white/80">{p.age}</span>
              {p.verified && <BadgeCheck size={22} className="mb-1 shrink-0 text-white" fill="var(--rose)" aria-label="Verified" />}
            </div>
            <p className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1.5 text-[12px] font-semibold text-white backdrop-blur-md">
              <MapPin size={12} /> {p.neighborhood}
              {p.city ? `, ${p.city}` : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="stagger space-y-5 px-4 py-5">
        <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
          <h2 className="font-sans text-[13px] font-semibold tracking-normal text-ink-faint">Your photos</h2>
          <p className="mb-3 mt-1 text-[12.5px] text-ink-faint">Only people in Dating see these. The first one is your card.</p>
          <DatingPhotos onCount={() => {}} onFirst={(url) => setCardPhoto(url)} />
        </section>
        <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-[13px] font-semibold tracking-normal text-ink-faint">About you</h2>
            {/* one control: Edit opens the field, Done saves it */}
            <button
              onClick={() => {
                if (!editing) return setEditing(true);
                const old = p.bio;
                setEditing(false);
                setP({ ...p, bio });
                patch({ bio }).then((ok) => {
                  if (!ok) {
                    setP((cur) => cur && { ...cur, bio: old });
                    setBio(old);
                  }
                });
              }}
              disabled={saving}
              className="press -my-2 -mr-3 flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-rose disabled:opacity-60"
            >
              {editing ? saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} /> : <Pencil size={13} />} {editing ? "Done" : "Edit"}
            </button>
          </div>
          {editing ? (
            <div className="pop-in mt-3">
              <textarea
                autoFocus
                aria-label="About you"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                maxLength={280}
                placeholder="Say something that starts a conversation."
                className="w-full resize-none rounded-2xl border border-line-strong bg-bg-2 px-3.5 py-3 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-rose"
              />
            </div>
          ) : (
            <p className="mt-2 text-[15px] leading-relaxed text-ink">
              {p.bio || <span className="text-ink-faint">Add a short bio so people know who they are matching with.</span>}
            </p>
          )}
        </section>


        <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-sans text-[13px] font-semibold tracking-normal text-ink-faint">Prompts</h2>
            <span className="tnum text-[12px] text-ink-faint">{prompts.length} of {MAX_PROMPTS}</span>
          </div>
          <div className="mt-3 space-y-2.5">
            {prompts.map((pr, idx) =>
              draft?.idx === idx ? null : (
                <div key={pr.q} className="rounded-2xl border border-line bg-bg-2 p-4">
                  <div className="flex items-start gap-2">
                    <p className="flex-1 text-[13px] font-semibold text-ink-soft">{pr.q}</p>
                    <button disabled={promptsState !== "ok"} onClick={() => setDraft({ idx, q: pr.q, a: pr.a })} aria-label={`Edit ${pr.q}`} className="press -m-1.5 grid size-8 place-items-center rounded-full text-rose">
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => {
                        haptic("tap");
                        const next = prompts.filter((_, k) => k !== idx);
                        const was = prompts;
                        setPrompts(next);
                        saveDating({ prompts: next }, () => setPrompts(was));
                      }}
                      aria-label={`Remove ${pr.q}`}
                      disabled={promptsState !== "ok" || savingDating}
                      className="press -m-1.5 grid size-8 place-items-center rounded-full text-ink-faint disabled:opacity-40"
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <p className="mt-1 font-display text-[19px] leading-snug text-ink">{pr.a}</p>
                </div>
              )
            )}

            {draft ? (
              <div className="pop-in rounded-2xl border border-rose/40 bg-bg-2 p-4">
                {draft.idx < 0 && (
                  <>
                    <div className="no-bar -mx-4 mb-2 flex gap-4 overflow-x-auto px-4" role="tablist" aria-label="Prompt categories">
                      {[...PROMPT_GROUPS.map((g) => g.label), "Write your own"].map((label, gi) => (
                        <button
                          key={label}
                          role="tab"
                          aria-selected={group === gi}
                          onClick={() => {
                            setGroup(gi);
                            if (gi === PROMPT_GROUPS.length) setDraft({ ...draft, q: "", own: true });
                            else setDraft({ ...draft, q: PROMPT_GROUPS[gi].prompts.find((q) => !prompts.some((x) => x.q === q)) ?? "", own: false });
                          }}
                          className={`shrink-0 border-b-2 pb-1.5 text-[13px] font-semibold transition-colors ${group === gi ? "border-rose text-ink" : "border-transparent text-ink-faint"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {!draft.own && (
                      <div className="no-bar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
                        {PROMPT_GROUPS[group].prompts.filter((q) => !prompts.some((x) => x.q === q)).map((q) => (
                          <button
                            key={q}
                            onClick={() => setDraft({ ...draft, q })}
                            aria-pressed={draft.q === q}
                            className={`press shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                              draft.q === q ? "border-transparent bg-rose text-white" : "border-line-strong text-ink-soft"
                            }`}
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
                {draft.own ? (
                  <input
                    value={draft.q}
                    onChange={(e) => setDraft({ ...draft, q: e.target.value })}
                    maxLength={80}
                    aria-label="Your question"
                    placeholder="Your question, like: The song I'd play on a road trip"
                    className="w-full rounded-xl border border-line-strong bg-bg px-3 py-2.5 text-[16px] font-semibold text-ink-soft outline-none placeholder:font-normal placeholder:text-ink-faint focus:border-rose"
                  />
                ) : (
                  <p className="text-[13px] font-semibold text-ink-soft">{draft.q}</p>
                )}
                <textarea
                  autoFocus
                  value={draft.a}
                  onChange={(e) => setDraft({ ...draft, a: e.target.value })}
                  rows={2}
                  maxLength={120}
                  aria-label={draft.q || "Your answer"}
                  placeholder="Be specific. Small real details beat big general ones."
                  className="mt-2 w-full resize-none rounded-xl border border-line-strong bg-bg px-3 py-2.5 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-rose"
                />
                <div className="mt-2 flex items-center gap-2">
                  <button onClick={commitDraft} disabled={!draft.a.trim() || draft.q.trim().length < 3 || savingDating} className="press inline-flex items-center gap-1.5 rounded-full bg-rose px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                    <Check size={15} /> Save
                  </button>
                  <button onClick={() => setDraft(null)} className="press rounded-full px-3 py-2 text-sm font-semibold text-ink-soft">Cancel</button>
                  <span className="tnum ml-auto text-[12px] text-ink-faint">{draft.a.length}/120</span>
                </div>
              </div>
            ) : (
              promptsState === "failed" ? (
                <button onClick={() => { setPromptsState("loading"); setTries((n) => n + 1); }} className="press flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line-strong py-3.5 text-sm font-semibold text-rose">
                  Couldn&apos;t load your prompts. Try again
                </button>
              ) : promptsState === "loading" ? (
                <Skeleton className="h-12 w-full rounded-2xl!" />
              ) : (
              prompts.length < MAX_PROMPTS && (
                <button
                  onClick={() => {
                    setGroup(0);
                    setDraft({ idx: -1, q: PROMPT_GROUPS[0].prompts.find((x) => !prompts.some((pr) => pr.q === x)) ?? "", a: "" });
                  }}
                  className="press flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line-strong py-3.5 text-sm font-semibold text-rose"
                >
                  <Plus size={16} /> {prompts.length ? "Add another prompt" : "Add a prompt people can reply to"}
                </button>
              ))
            )}
          </div>
        </section>

        {details && (
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="font-sans text-[13px] font-semibold tracking-normal text-ink-faint">Your details</h2>
              <span aria-live="polite" className="text-[12px] text-ink-faint">{detailsSaved ? "Saved" : ""}</span>
            </div>
            <DatingDetailsEditor value={details} onChange={changeDetails} />
          </section>
        )}

        <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
          <h2 className="font-sans text-[13px] font-semibold tracking-normal text-ink-faint">Opening question</h2>
          <p className="mt-1 text-[13px] text-ink-soft">New matches see this at the top of your chat, so nobody has to open with hey.</p>
          <input
            value={opener}
            onChange={(e) => setOpener(e.target.value)}
            maxLength={140}
            aria-label="Opening question"
            placeholder="Settle this: biryani from Paradise or Bawarchi?"
            className="mt-3 h-11 w-full rounded-full border border-line-strong bg-bg-2 px-4 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-rose"
          />
          {opener.trim() !== savedOpener && (
            <button onClick={() => saveDating({ openingQuestion: opener }, () => setOpener(savedOpener))} disabled={savingDating || promptsState !== "ok"} className="press pop-in mt-2 inline-flex items-center gap-1.5 rounded-full bg-rose px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              <Check size={15} /> Save
            </button>
          )}
        </section>

        <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
          <h2 className="font-sans text-[13px] font-semibold tracking-normal text-ink-faint">Show me</h2>
          <div className="mt-3 flex gap-2">
            {SEEKING.map((s) => {
              const active = p.seeking === s.key;
              return (
                <button
                  key={s.key}
                  onClick={() => {
                    const old = p.seeking;
                    if (old === s.key) return;
                    setP({ ...p, seeking: s.key });
                    patch({ seeking: s.key }).then((ok) => !ok && setP((cur) => cur && { ...cur, seeking: old }));
                  }}
                  aria-pressed={active}
                  className={`press relative flex-1 rounded-full border py-2.5 text-sm font-semibold transition-colors duration-200 ${
                    active ? "border-transparent text-white" : "border-line-strong text-ink-soft"
                  }`}
                >
                  {/* the rose pill slides between options instead of blinking */}
                  {active && (
                    <motion.span
                      layoutId="seeking-pill"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 38 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#ff6a8b] to-rose-deep"
                      style={{ boxShadow: "var(--shadow-rose)" }}
                    />
                  )}
                  <span className="relative">{s.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {p.interests.length > 0 && (
          <section className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-5">
            <h2 className="font-sans text-[13px] font-semibold tracking-normal text-ink-faint">Interests</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {p.interests.map((t) => (
                <span key={t} className="rounded-full border border-white/15 px-3 py-1.5 text-[13px] font-medium text-ink">
                  {t}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
