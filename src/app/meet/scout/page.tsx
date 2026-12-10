"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Users, CalendarDays, UsersRound, Radio, ArrowLeft, ChevronRight } from "lucide-react";
import { ListSkeleton } from "@/components/Skeleton";

type Intent = "people" | "plans" | "groups" | "vibes";
const INTENTS: { key: Intent; label: string; Icon: typeof Users; endpoint: string; field: string }[] = [
  { key: "people", label: "People", Icon: Users, endpoint: "/api/meet/people", field: "people" },
  { key: "plans", label: "Plans", Icon: CalendarDays, endpoint: "/api/meet/plans", field: "plans" },
  { key: "groups", label: "Groups", Icon: UsersRound, endpoint: "/api/meet/groups", field: "groups" },
  { key: "vibes", label: "Vibes", Icon: Radio, endpoint: "/api/meet/vibes", field: "vibes" },
];

export default function Scout() {
  const router = useRouter();
  const [intent, setIntent] = useState<Intent>("people");
  const [items, setItems] = useState<Record<string, unknown>[] | null>(null);

  const run = useCallback((i: Intent) => {
    const cfg = INTENTS.find((x) => x.key === i)!;
    fetch(cfg.endpoint).then((r) => r.json()).then((d) => setItems(d[cfg.field] ?? [])).catch(() => setItems([]));
  }, []);

  useEffect(() => { run(intent); }, [intent, run]);

  return (
    <div className="px-4 pt-3">
      <button onClick={() => router.back()} className="press mb-3 grid size-9 place-items-center rounded-full bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-card)" }}>
        <ArrowLeft size={18} />
      </button>
      <div className="flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-2xl bg-mint-soft text-mint-deep"><Sparkles size={18} /></span>
        <div>
          <h1 className="font-display text-2xl font-semibold leading-none text-ink">Scout</h1>
          <p className="text-[13px] text-ink-soft">Find what is around you, fast.</p>
        </div>
      </div>

      <div className="no-bar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {INTENTS.map((it) => {
          const active = intent === it.key;
          return (
            <button
              key={it.key}
              onClick={() => {
                if (active) return;
                setItems(null);
                setIntent(it.key);
              }}
              aria-pressed={active}
              className={`press flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200 ${
                active ? "border-mint bg-mint text-white" : "border-line-strong bg-surface text-ink-soft"
              }`}
            >
              <it.Icon size={15} /> {it.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        {items === null ? (
          <div className="-mx-4 -mt-4"><ListSkeleton count={5} /></div>
        ) : items.length === 0 ? (
          <p className="py-12 text-center text-sm text-ink-soft">Nothing found right now.</p>
        ) : (
          <div key={intent} className="stagger space-y-2.5">
            {intent === "people" && (items as { id: string; name: string; age: number; neighborhood: string; photo: string; shared: string[] }[]).map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5" style={{ boxShadow: "var(--shadow-card)" }}>
                <img src={p.photo} alt="" className="size-12 rounded-full object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[15px] font-semibold text-ink">{p.name} <span className="tnum text-[13px] font-light text-ink-soft">{p.age}</span></p>
                  <p className="truncate text-[12px] text-ink-soft">{p.shared?.length ? p.shared.slice(0, 2).join(", ") : p.neighborhood}</p>
                </div>
              </div>
            ))}
            {intent === "plans" && (items as { id: string; title: string; category: string; when: string; spotsLeft: number }[]).map((p) => (
              <button key={p.id} onClick={() => router.push(`/meet/plans/${p.id}`)} className="press lift flex w-full items-center justify-between rounded-2xl border border-line bg-surface p-3 text-left" style={{ boxShadow: "var(--shadow-card)" }}>
                <div className="min-w-0">
                  <p className="truncate font-display text-[15px] font-semibold text-ink">{p.title}</p>
                  <p className="text-[12px] text-ink-soft">{p.category} · {p.when}</p>
                </div>
                <span className="tnum shrink-0 text-[12px] font-semibold text-mint-deep">{p.spotsLeft} left</span>
              </button>
            ))}
            {intent === "groups" && (items as { id: string; name: string; category: string; memberCount: number }[]).map((g) => (
              <button key={g.id} onClick={() => router.push(`/meet/groups/${g.id}`)} className="press lift flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left" style={{ boxShadow: "var(--shadow-card)" }}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint-soft text-mint-deep"><UsersRound size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[15px] font-semibold text-ink">{g.name}</p>
                  <p className="text-[12px] text-ink-soft">{g.category} · <span className="tnum">{g.memberCount}</span> members</p>
                </div>
                <ChevronRight size={16} className="shrink-0 text-ink-faint" />
              </button>
            ))}
            {intent === "vibes" && (items as { id: string; title: string; topic: string; live: number }[]).map((v) => (
              <button key={v.id} onClick={() => router.push(`/vibe/${v.id}`)} className="press lift flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left" style={{ boxShadow: "var(--shadow-card)" }}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint-soft text-mint-deep"><Radio size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[15px] font-semibold text-ink">{v.title}</p>
                  <p className="truncate text-[12px] text-ink-soft">{v.topic}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-semibold text-mint-deep">
                  <span className="relative flex size-1.5">
                    <span className="pulse-ring absolute inline-flex size-full rounded-full bg-mint-deep" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-mint-deep" />
                  </span>
                  <span className="tnum">{v.live}</span> live
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
