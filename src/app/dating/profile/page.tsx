"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Loader2, BadgeCheck, MapPin, Check, Pencil } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";

type Profile = {
  name: string;
  age: number;
  neighborhood: string;
  city: string;
  bio: string;
  seeking: "women" | "men" | "everyone";
  interests: string[];
  photo: string;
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
  const [saving, setSaving] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    fetch("/api/me/profile")
      .then((r) => r.json())
      .then((d) => {
        setP(d);
        setBio(d.bio ?? "");
      })
      .catch(() => {});
  }, []);

  async function patch(body: Record<string, unknown>) {
    setSaving(true);
    try {
      await fetch("/api/me/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    } finally {
      setSaving(false);
    }
  }

  if (!p) {
    return (
      <div role="status" aria-label="Loading your profile">
        <div className="relative mx-4 mt-[max(1rem,env(safe-area-inset-top))] h-[52dvh]">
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
      <div className="px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <h1 className="pb-3 font-display text-[32px] font-semibold leading-none text-ink">Your card</h1>
        <div className="relative h-[52dvh] w-full overflow-hidden rounded-[32px] bg-surface-2" style={{ boxShadow: "var(--shadow-card)" }}>
          <motion.img
            src={p.photo}
            alt={p.name}
            initial={reduce ? false : { scale: 1.06 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0707] via-[#0b0707]/40 via-30% to-transparent to-55%" />
          <span className="absolute left-4 top-4 rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-semibold text-white backdrop-blur-md">How others see you</span>
          <div className="rise absolute inset-x-0 bottom-0 p-5">
            <div className="flex items-end gap-2.5">
              <h2 className="font-display text-[44px] font-normal leading-[0.9] text-white">{p.name.split(" ")[0]}</h2>
              <span className="tnum font-display text-[32px] font-light leading-[0.9] text-white/55">{p.age}</span>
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
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-[13px] font-semibold tracking-normal text-ink-faint">About you</h2>
            <button onClick={() => setEditing((v) => !v)} className="press -my-1.5 -mr-2 flex items-center gap-1 rounded-full px-2 py-1.5 text-xs font-semibold text-rose">
              <Pencil size={13} /> {editing ? "Done" : "Edit"}
            </button>
          </div>
          {editing ? (
            <div className="pop-in mt-3">
              <textarea
                autoFocus
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                maxLength={280}
                placeholder="Say something that starts a conversation."
                className="w-full resize-none rounded-2xl border border-line-strong bg-bg-2 px-3.5 py-3 text-[15px] text-ink outline-none placeholder:text-ink-faint focus:border-rose"
              />
              <button
                onClick={() => {
                  patch({ bio });
                  setEditing(false);
                  setP({ ...p, bio });
                }}
                disabled={saving}
                className="press mt-2 inline-flex items-center gap-1.5 rounded-full bg-rose px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Save
              </button>
            </div>
          ) : (
            <p className="mt-2 text-[15px] leading-relaxed text-ink">
              {p.bio || <span className="text-ink-faint">Add a short bio so people know who they are matching with.</span>}
            </p>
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
                    setP({ ...p, seeking: s.key });
                    patch({ seeking: s.key });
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
