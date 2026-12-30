"use client";

import { FirstWeek } from "@/components/FirstWeek";
import { useCallback, useEffect, useRef, useState } from "react";
import { RetryCard } from "@/components/RetryCard";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, animate, useReducedMotion } from "framer-motion";
import { ConfirmSheet } from "@/components/ConfirmSheet";
import { errorOf } from "../plans/oops";
import { Skeleton } from "@/components/Skeleton";
import { coverFor } from "@/lib/covers";
import { PhotoEdit } from "@/components/PhotoEdit";
import { switchWorld } from "@/lib/worldSwitch";
import { Sparkles, MapPin, CalendarDays, UsersRound, Flame, ArrowLeftRight, LogOut, Settings, Heart, PenLine, ChevronRight, ImageIcon, Megaphone, Trash2 } from "lucide-react";

type Post = { id: string; text: string; image: string | null; likeCount: number; ago: string };
type Me = {
  datingOn?: boolean;
  datingStatus?: "new" | "on" | "paused";
  name: string;
  neighborhood: string;
  city: string;
  photo: string;
  hasPhoto?: boolean;
  interests: string[];
  streak: number;
  groupsJoined: number;
  plansJoined: number;
  friendCount: number;
  requestCount: number;
  followers: number;
  following: number;
  followRequests: number;
  age?: number | null;
  dob?: string | null;
  privacy?: string | null;
  posts: Post[];
};

const MIN_DOTS = 8;
const MAX_DOTS = 12;

export default function You() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [founding, setFounding] = useState<{ city: string; rank: number } | null>(null);

  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState<string | null>(null); // the post you're about to delete
  async function removePost(id: string) {
    const r = await fetch(`/api/meet/posts/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
    if (!r?.ok && r?.status !== 404) return r ? await errorOf(r, "Couldn't delete that. Try again.") : "Couldn't delete that. Try again.";
    setMe((m) => m && { ...m, posts: m.posts.filter((p) => p.id !== id) });
    setAsking(null);
    return null;
  }
  const loadMe = useCallback(() => {
    fetch("/api/meet/me")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => setMe(d.error ? null : d))
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    loadMe();
    fetch("/api/meet/city").then((r) => r.json()).then((d) => d?.founding && setFounding({ city: d.city, rank: d.rank })).catch(() => {});
  }, [loadMe]);

  // same circle reveal and sound as the world switch in the header (it also saves the mode)
  const toDating = (e: React.MouseEvent<HTMLElement>) => switchWorld("dating", e.currentTarget, router);

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    router.push("/welcome");
  }

  if (!me && failed) return <div className="pt-6"><RetryCard title="Couldn't load your profile" onRetry={() => { setFailed(false); loadMe(); }} /></div>;
  if (!me) return <YouSkeleton />;

  // drafts saved with neither text nor image render as empty cards; hide them
  const posts = me.posts.filter((p) => p.text || p.image);
  const photoPosts = posts.filter((p) => p.image);
  const textPosts = posts.filter((p) => !p.image);
  const place = [me.neighborhood, me.city].filter(Boolean).join(", ");
  const dots = Math.min(MAX_DOTS, Math.max(MIN_DOTS, me.streak));

  return (
    <div className="px-4 pt-2">
      {/* cover: their neighbourhood at dusk, tinted toward Friends mint */}
      <section className="relative">
        <div className="relative h-44 overflow-hidden rounded-[28px] bg-mint-deep">
          <img loading="lazy" decoding="async" src={coverFor("neighbourhood", me.neighborhood, 900)} alt="" className="h-full w-full object-cover" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#06301b]/85 via-[#0a8b4b]/35 to-transparent" />
          <p className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-[12px] font-semibold text-white backdrop-blur-md">
            <MapPin size={12} /> {me.neighborhood || me.city}
          </p>
          <Link
            href="/settings"
            aria-label="Settings"
            className="press absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-black/25 text-white backdrop-blur-md"
          >
            <Settings size={18} />
          </Link>
        </div>

        <div className="-mt-12 flex items-end justify-between px-4">
          <PhotoEdit photo={me.photo} name={me.name} hasPhoto={me.hasPhoto} onChange={(p) => p.profile && setMe({ ...me, photo: p.profile, hasPhoto: true })} />
          <Link
            href="/meet/you/edit"
            className="press mb-1 flex h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold text-ink"
          >
            <PenLine size={14} /> Edit profile
          </Link>
        </div>
      </section>

      <header className="rise mt-3 px-1" style={{ animationDelay: "60ms" }}>
        <h1 className="font-display text-[32px] font-semibold leading-tight text-ink">{me.name}{me.age != null && <span className="tnum font-normal text-ink-soft">, {me.age}</span>}</h1>
        <p className="mt-0.5 text-[14px] text-ink-soft">
          {place}
          {me.streak > 0 && <span className="text-ink-faint"> · out every week for {me.streak} {me.streak === 1 ? "week" : "weeks"}</span>}
        </p>
        {!me.hasPhoto && (
          <p className="mt-1.5 text-[13px] text-mint-deep">Tap the camera to add your photo, so people know who to look for.</p>
        )}
        {founding && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#fdf0d2] px-3 py-1 text-[12.5px] font-semibold text-[#7a4f00]">
            <Sparkles size={13} /> Founding member of Spot {founding.city} · #{founding.rank}
          </p>
        )}
      </header>

      {/* your people, one tap away */}
      <nav aria-label="Your people" className="mt-4 grid grid-cols-3 divide-x divide-line rounded-3xl border border-line bg-surface">
        {([["friends", me.friendCount, "Friends", me.requestCount], ["following", me.following, "Following", 0], ["followers", me.followers, "Followers", me.followRequests]] as const).map(([tab, n, l, waiting]) => (
          <Link key={tab} href={`/meet/you/friends?tab=${tab}`} className="press relative py-3 text-center">
            <span className="tnum block font-display text-[24px] font-semibold leading-none text-ink">{n ?? 0}</span>
            <span className="mt-1 block text-[13px] text-ink-soft">{l}</span>
            {waiting > 0 && <span aria-label={`${waiting} waiting for your answer`} className="tnum absolute right-3 top-2 grid h-5 min-w-5 place-items-center rounded-full bg-rose px-1 text-[11px] font-semibold text-white">{waiting}</span>}
          </Link>
        ))}
      </nav>

      {/* new to the city: a short path in, until it's done */}
      <div className="-mx-4">
        <FirstWeek />
      </div>

      <div className="stagger mt-5 grid grid-cols-2 gap-3">
        <Stat Icon={CalendarDays} value={me.plansJoined} label="Plans joined" />
        <Stat Icon={UsersRound} value={me.groupsJoined} label={me.groupsJoined === 1 ? "Group" : "Groups"} />
        <div className="rounded-3xl bg-mint-soft p-4">
          <div className="flex items-start justify-between">
            <p className="font-display text-[40px] font-semibold leading-none text-mint-deep"><CountUp to={me.streak} /></p>
            <Flame size={18} className="text-mint-deep" />
          </div>
          <p className="mt-1 text-[13px] font-medium text-ink-soft">Week streak</p>
          {/* one dot per recent week, filled for each week of the streak (at least eight dots, at most twelve) */}
          <div className="mt-3 flex gap-1" aria-hidden>
            {Array.from({ length: dots }, (_, k) => (
              <span key={k} className={`h-1.5 flex-1 rounded-full ${k >= dots - Math.min(me.streak, dots) ? "bg-mint" : "bg-mint/20"}`} />
            ))}
          </div>
        </div>
        <Stat Icon={PenLine} value={posts.length} label={posts.length === 1 ? "Post" : "Posts"} />
      </div>


      {me.interests.length > 0 && (
        <section className="mt-7">
          <h2 className="px-1 font-display text-[22px] font-semibold text-ink">Into</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {me.interests.map((t) => (
              <span key={t} className="rounded-full border border-line bg-surface px-3.5 py-2 text-[13px] font-semibold text-ink">{t}</span>
            ))}
          </div>
        </section>
      )}

      <section className="mt-7">
        <div className="flex items-end justify-between px-1">
          <h2 className="font-display text-[22px] font-semibold text-ink">Posts</h2>
          <Link href="/meet/you/memories" className="press -mr-2 flex min-h-10 items-center gap-0.5 whitespace-nowrap px-2 text-[13px] font-semibold text-mint-deep">
            Memories <ChevronRight size={15} />
          </Link>
        </div>
        {posts.length === 0 ? (
          <div className="mt-3 flex flex-col items-center rounded-3xl border border-line bg-surface px-6 py-8 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-mint-soft text-mint-deep"><ImageIcon size={20} /></span>
            <p className="mt-3 text-[14px] text-ink-soft">Nothing posted yet</p>
            <Link href="/meet" className="press mt-3 rounded-full bg-mint px-4 py-2 text-[13px] font-semibold text-white">Share from Home</Link>
          </div>
        ) : (
          <>
            {photoPosts.length > 0 && (
              <div className="stagger mt-3 grid grid-cols-3 gap-1 overflow-hidden rounded-2xl">
                {photoPosts.map((p) => (
                  <div key={p.id} className="relative aspect-square bg-surface-2">
                    <img loading="lazy" decoding="async" src={p.image!} alt={p.text || "Post photo"} className="h-full w-full object-cover" />
                    <button onClick={() => setAsking(p.id)} aria-label="Delete this post" className="press absolute right-1 top-1 grid size-8 place-items-center rounded-full bg-black/60 text-white">
                      <Trash2 size={14} />
                    </button>
                    {p.likeCount > 0 && (
                      <span className="tnum absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[11px] font-semibold text-white drop-shadow">
                        <Heart size={11} fill="currentColor" /> {p.likeCount}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
            {textPosts.length > 0 && (
              <div className="stagger mt-3 space-y-2">
                {textPosts.map((p) => (
                  <article key={p.id} className="rounded-2xl border border-line bg-surface px-4 py-3.5">
                    <div className="flex items-start gap-2">
                      <p className="min-w-0 flex-1 font-display text-[17px] leading-snug text-ink">{p.text}</p>
                      <button onClick={() => setAsking(p.id)} aria-label="Delete this post" className="press -mr-2 -mt-1.5 grid size-10 shrink-0 place-items-center rounded-full text-ink-faint">
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="tnum mt-2 flex items-center gap-3 text-[12px] text-ink-faint">
                      <span className="flex items-center gap-1"><Heart size={12} /> {p.likeCount}</span>
                      <span>{p.ago} ago</span>
                    </p>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      <AnimatePresence>
        {asking && (
          <ConfirmSheet
            title="Delete this post?"
            body="It goes from the feed for everyone, along with its likes and comments. This can't be undone."
            confirm="Delete post"
            onClose={() => setAsking(null)}
            onConfirm={() => removePost(asking)}
          />
        )}
      </AnimatePresence>

      <nav className="mt-7 overflow-hidden rounded-3xl border border-line bg-surface">
        {/* Dating is easy to find but never sold: a plain row that says what it is, no faces, no counts, no "someone likes you" */}
        {me.datingOn ? (
          <Row onClick={toDating} tile="bg-rose text-white" Icon={ArrowLeftRight} label="Switch to Dating" />
        ) : me.datingStatus === "paused" ? (
          <Row href="/dating" tile="bg-surface-2 text-ink-soft" Icon={Heart} label="Dating is paused" sub="Your card is hidden. Resume any time." />
        ) : (
          <Row href="/dating/join" tile="bg-surface-2 text-ink-soft" Icon={Heart} label="Dating on Spot" sub="A separate, private space. Only if you want it." />
        )}
        <Row href="/advertise" tile="bg-surface-2 text-ink-soft" Icon={Megaphone} label="Advertise on Spot" sub="For cafes, turfs, gyms and shops" />
        <Row href="/settings" tile="bg-ink text-bg" Icon={Settings} label="Settings" />
        <Row onClick={logout} tile="bg-surface-2 text-ink-soft" Icon={LogOut} label="Log out" last />
      </nav>
    </div>
  );
}

function Stat({ Icon, value, label }: { Icon: typeof Flame; value: number; label: string }) {
  return (
    <div className="rounded-3xl bg-mint-soft p-4">
      <div className="flex items-start justify-between">
        <p className="font-display text-[40px] font-semibold leading-none text-mint-deep"><CountUp to={value} /></p>
        <Icon size={18} className="text-mint-deep" />
      </div>
      <p className="mt-1 text-[13px] font-medium text-ink-soft">{label}</p>
    </div>
  );
}

function Row({ href, onClick, tile, Icon, label, sub, last }: { href?: string; onClick?: (e: React.MouseEvent<HTMLElement>) => void; tile: string; Icon: typeof Flame; label: string; sub?: string; last?: boolean }) {
  const body = (
    <>
      <span className={`grid size-8 shrink-0 place-items-center rounded-[10px] ${tile}`}><Icon size={16} /></span>
      <span className={`flex flex-1 items-center justify-between self-stretch py-3.5 ${last ? "" : "border-b border-line"}`}>
        <span className="min-w-0">
          <span className="block text-[15px] font-medium text-ink">{label}</span>
          {sub && <span className="block text-[12.5px] text-ink-faint">{sub}</span>}
        </span>
        <ChevronRight size={17} className="text-ink-faint" />
      </span>
    </>
  );
  const cls = "flex w-full items-center gap-3 pl-4 pr-3 text-left transition-colors active:bg-surface-2";
  return href ? <Link href={href} className={cls}>{body}</Link> : <button onClick={onClick} className={cls}>{body}</button>;
}

// counts from 0 to the value once on mount; text is written straight to the node, no re-renders
function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || to <= 0) return;
    const c = animate(0, to, { duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => (el.textContent = String(Math.round(v))) });
    return () => c.stop();
  }, [to, reduce]);
  return <span ref={ref} className="tnum">{to}</span>;
}

function YouSkeleton() {
  return (
    <div role="status" aria-label="Loading profile" className="px-4 pt-2">
      <Skeleton className="h-44 w-full rounded-[28px]!" />
      <div className="-mt-12 px-4">
        <Skeleton className="size-24 rounded-full! ring-4 ring-bg" />
      </div>
      <Skeleton className="mt-3 h-8 w-40" />
      <Skeleton className="mt-2 h-3.5 w-56" />
      <div className="mt-5 grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[104px] rounded-3xl!" />
        ))}
      </div>
    </div>
  );
}
