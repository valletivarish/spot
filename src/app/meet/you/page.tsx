"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, CalendarDays, UsersRound, Flame, ArrowLeftRight, LogOut, Settings, Heart, Grid3x3 } from "lucide-react";

type Post = { id: string; text: string; image: string | null; likeCount: number; ago: string };
type Me = {
  name: string;
  neighborhood: string;
  city: string;
  photo: string;
  interests: string[];
  streak: number;
  groupsJoined: number;
  plansJoined: number;
  posts: Post[];
};

export default function You() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    fetch("/api/meet/me").then((r) => r.json()).then((d) => setMe(d.error ? null : d)).catch(() => setMe(null));
  }, []);

  async function toDating() {
    try {
      await fetch("/api/me/mode", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode: "dating" }) });
    } catch {}
    router.push("/dating");
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    router.push("/");
  }

  if (!me) {
    return (
      <div className="grid h-[70dvh] place-items-center">
        <Loader2 className="animate-spin text-mint" />
      </div>
    );
  }

  const stats = [
    { Icon: CalendarDays, label: "Plans", value: me.plansJoined },
    { Icon: UsersRound, label: "Groups", value: me.groupsJoined },
    { Icon: Flame, label: "Week streak", value: me.streak },
  ];

  return (
    <div className="px-4 pt-4">
      <div className="flex flex-col items-center text-center">
        <img src={me.photo} alt={me.name} className="size-24 rounded-full border-2 border-surface object-cover" style={{ boxShadow: "var(--shadow-card)" }} />
        <h1 className="mt-3 font-display text-2xl font-semibold text-ink">{me.name}</h1>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-soft">
          <MapPin size={14} className="text-mint-deep" /> {me.neighborhood}
          {me.city ? `, ${me.city}` : ""}
        </p>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-surface p-3 text-center" style={{ boxShadow: "var(--shadow-card)" }}>
            <s.Icon size={18} className="mx-auto text-mint-deep" />
            <p className="tnum mt-1.5 font-display text-xl font-semibold text-ink">{s.value}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">{s.label}</p>
          </div>
        ))}
      </div>

      {me.interests.length > 0 && (
        <section className="mt-5 rounded-3xl border border-line bg-surface p-4">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-faint">Interests</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {me.interests.map((t) => (
              <span key={t} className="rounded-full bg-mint-soft px-3 py-1.5 text-[13px] font-semibold text-mint-deep">{t}</span>
            ))}
          </div>
        </section>
      )}

      <section className="mt-5">
        <h2 className="mb-2 flex items-center gap-1.5 px-1 font-display text-base font-semibold text-ink">
          <Grid3x3 size={15} className="text-mint-deep" /> Your posts
        </h2>
        {me.posts.length === 0 ? (
          <p className="rounded-3xl border border-line bg-surface p-6 text-center text-sm text-ink-soft">No posts yet. Share something from Home.</p>
        ) : (
          <div className="space-y-3">
            {me.posts.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-3xl border border-line bg-surface" style={{ boxShadow: "var(--shadow-card)" }}>
                {p.image && <img src={p.image} alt="" className="w-full object-cover" />}
                <div className="p-4">
                  {p.text && <p className="text-[15px] leading-relaxed text-ink">{p.text}</p>}
                  <div className="mt-2 flex items-center gap-3 text-[12px] text-ink-faint">
                    <span className="flex items-center gap-1"><Heart size={13} /> {p.likeCount}</span>
                    <span>{p.ago}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="mt-5 space-y-2.5">
        <button
          onClick={toDating}
          className="press flex w-full items-center justify-center gap-2 rounded-2xl border border-rose/40 bg-rose-soft py-3 font-bold text-rose"
        >
          <ArrowLeftRight size={17} /> Switch to Dating
        </button>
        <button
          onClick={() => router.push("/settings")}
          className="press flex w-full items-center justify-center gap-2 rounded-2xl border border-line-strong py-3 font-semibold text-ink-soft"
        >
          <Settings size={17} /> Settings
        </button>
        <button
          onClick={logout}
          className="press flex w-full items-center justify-center gap-2 rounded-2xl border border-line-strong py-3 font-semibold text-ink-soft"
        >
          <LogOut size={17} /> Log out
        </button>
      </div>
    </div>
  );
}
