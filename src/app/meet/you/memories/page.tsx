"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Heart, ImageIcon, MapPin } from "lucide-react";
import { Skeleton } from "@/components/Skeleton";

type Memory = { kind: "post" | "plan"; id: string; at: string; text: string; image: string | null; likeCount: number; place: string };

const monthOf = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const dayOf = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function Memories() {
  const router = useRouter();
  const [items, setItems] = useState<Memory[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/api/meet/memories")
      .then((r) => r.json())
      .then((d) => (Array.isArray(d.items) ? setItems(d.items) : setFailed(true)))
      .catch(() => setFailed(true));
  }, []);

  // newest month first; items already come sorted
  const months: [string, Memory[]][] = [];
  for (const m of items ?? []) {
    const key = monthOf(m.at);
    if (months.at(-1)?.[0] === key) months.at(-1)![1].push(m);
    else months.push([key, [m]]);
  }

  return (
    <div className="px-4 pt-2 pb-8">
      <button
        onClick={() => router.back()}
        aria-label="Back"
        className="press mb-3 grid size-10 place-items-center rounded-full bg-surface text-ink-soft"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <ArrowLeft size={18} />
      </button>
      <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight text-ink">Memories</h1>
      <p className="mt-2 text-[14px] text-ink-soft">Your posts and the plans you went to</p>

      {failed ? (
        <p className="mt-8 text-center text-[14px] text-ink-soft">Couldn&apos;t load your memories. Go back and try again.</p>
      ) : !items ? (
        <div role="status" aria-label="Loading memories" className="mt-6 grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="aspect-[4/5] rounded-3xl!" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-3xl border border-line bg-surface px-6 py-8 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-mint-soft text-mint-deep"><ImageIcon size={20} /></span>
          <p className="mt-3 text-[14px] text-ink-soft">Post your day or join a plan and it shows up here</p>
          <Link href="/meet" className="press mt-3 rounded-full bg-mint px-4 py-2 text-[13px] font-semibold text-white">Share from Home</Link>
        </div>
      ) : (
        months.map(([month, list]) => (
          <section key={month} className="mt-7">
            <h2 className="px-1 font-display text-[22px] font-semibold text-ink">{month}</h2>
            <div className="stagger mt-3 grid grid-cols-2 gap-3">
              {list.map((m) => (
                <MemoryCard key={m.kind + m.id} m={m} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function MemoryCard({ m }: { m: Memory }) {
  const Icon = m.kind === "plan" ? CalendarDays : MapPin;
  if (!m.image) {
    return (
      <article className="flex aspect-[4/5] flex-col justify-between rounded-3xl border border-line bg-surface p-4">
        <p className="line-clamp-6 font-display text-[17px] leading-snug text-ink">{m.text}</p>
        <Meta m={m} Icon={Icon} />
      </article>
    );
  }
  return (
    <article className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-surface-2">
      <img src={m.image} alt={m.text || "Memory photo"} loading="lazy" className="h-full w-full object-cover" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-3 text-white">
        {m.text && <p className="line-clamp-2 text-[13px] font-semibold leading-snug">{m.text}</p>}
        <Meta m={m} Icon={Icon} light />
      </div>
    </article>
  );
}

function Meta({ m, Icon, light }: { m: Memory; Icon: typeof MapPin; light?: boolean }) {
  return (
    <p className={`tnum mt-1.5 flex items-center gap-2 text-[11.5px] ${light ? "text-white/80" : "text-ink-faint"}`}>
      <span className="shrink-0 whitespace-nowrap">{dayOf(m.at)}</span>
      {m.place && (
        <span className="flex min-w-0 items-center gap-1">
          <Icon size={11} className="shrink-0" />
          <span className="truncate">{m.place}</span>
        </span>
      )}
      {m.likeCount > 0 && (
        <span className="ml-auto flex items-center gap-1">
          <Heart size={11} /> {m.likeCount}
        </span>
      )}
    </p>
  );
}
