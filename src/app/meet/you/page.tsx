"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { animate, useReducedMotion } from "framer-motion";
import { Skeleton } from "@/components/Skeleton";
import { MapPin, CalendarDays, UsersRound, Flame, ArrowLeftRight, LogOut, Settings, Heart, Grid3x3 } from "lucide-react";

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

  if (!me) return <YouSkeleton />;

  // drafts saved with neither text nor image render as empty cards; hide them
  const posts = me.posts.filter((p) => p.text || p.image);

  const stats = [
    { Icon: CalendarDays, label: "Plans", value: me.plansJoined },
    { Icon: UsersRound, label: "Groups", value: me.groupsJoined },
    { Icon: Flame, label: "Week streak", value: me.streak },
  ];

  return (
    <div className="px-4 pt-4">
      <div className="flex flex-col items-center text-center">
        <div className="pop-in relative">
          <span aria-hidden className="absolute -inset-1.5 rounded-full bg-mint-soft" />
          <img src={me.photo} alt={me.name} className="relative size-24 rounded-full border-2 border-surface object-cover" style={{ boxShadow: "var(--shadow-card)" }} />
        </div>
        <h1 className="rise mt-4 font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-ink" style={{ animationDelay: "60ms" }}>{me.name}</h1>
        <p className="rise mt-1 flex items-center gap-1.5 text-sm text-ink-soft" style={{ animationDelay: "110ms" }}>
          <MapPin size={14} className="text-mint-deep" /> {me.neighborhood}
          {me.city ? `, ${me.city}` : ""}
        </p>
      </div>

      <div className="stagger mt-6 grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-surface p-3 text-center" style={{ boxShadow: "var(--shadow-card)" }}>
            <span className="mx-auto grid size-8 place-items-center rounded-full bg-mint-soft">
              <s.Icon size={16} className="text-mint-deep" />
            </span>
            <p className="tnum mt-1.5 font-display text-2xl font-semibold text-ink"><CountUp to={s.value} /></p>
            <p className="text-[11px] font-semibold text-ink-faint">{s.label}</p>
          </div>
        ))}
      </div>

      {me.interests.length > 0 && (
        <section className="mt-5 rounded-3xl border border-line bg-surface p-4">
          <h2 className="text-[13px] font-semibold text-ink-faint">Interests</h2>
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
        {posts.length === 0 ? (
          <p className="rounded-3xl border border-line bg-surface p-6 text-center text-sm text-ink-soft">No posts yet. Share something from Home.</p>
        ) : (
          <div className="stagger space-y-3">
            {posts.map((p) => (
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

      <div className="mt-6 space-y-2.5">
        <button
          onClick={toDating}
          className="press flex w-full items-center justify-center gap-2 rounded-2xl border border-rose/40 bg-rose-soft py-3 font-semibold text-rose"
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

// counts from 0 to the value once on mount; text is written straight to the node, no re-renders
function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || to <= 0) return;
    const c = animate(0, to, { duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => (el.textContent = String(Math.round(v))) });
    return () => c.stop();
  }, [to, reduce]);
  return <span ref={ref}>{to}</span>;
}

function YouSkeleton() {
  return (
    <div role="status" aria-label="Loading profile" className="px-4 pt-4">
      <div className="flex flex-col items-center">
        <Skeleton className="size-24 rounded-full!" />
        <Skeleton className="mt-4 h-6 w-32" />
        <Skeleton className="mt-2 h-3.5 w-44" />
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col items-center rounded-2xl border border-line bg-surface p-3">
            <Skeleton className="size-8 rounded-full!" />
            <Skeleton className="mt-2 h-6 w-8" />
            <Skeleton className="mt-1.5 h-2.5 w-12" />
          </div>
        ))}
      </div>
      <div className="mt-5 rounded-3xl border border-line bg-surface p-4">
        <Skeleton className="h-2.5 w-20" />
        <div className="mt-3 flex flex-wrap gap-2">
          {["w-24", "w-20", "w-16", "w-28"].map((w) => (
            <Skeleton key={w} className={`h-8 rounded-full! ${w}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
