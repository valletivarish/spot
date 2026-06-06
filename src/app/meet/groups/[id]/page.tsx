"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, MapPin, UsersRound, Check, Repeat, CalendarDays, Clock } from "lucide-react";

type Session = { id: string; title: string; when: string; venue: string; going: number; spotsLeft: number };
type Detail = {
  id: string;
  name: string;
  category: string;
  neighborhood: string;
  description: string;
  womenOnly: boolean;
  memberCount: number;
  cadence: string;
  sessions: Session[];
  joined: boolean;
  members: { id: string; name: string; role: string; photo: string }[];
};

export default function GroupDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [g, setG] = useState<Detail | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/meet/groups/${id}`).then((r) => r.json()).then((d) => setG(d.error ? null : d)).catch(() => setG(null));
  }, [id]);

  async function toggle() {
    if (!g) return;
    setBusy(true);
    const next = !g.joined;
    setG({ ...g, joined: next, memberCount: g.memberCount + (next ? 1 : -1) });
    try {
      await fetch(`/api/meet/groups/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: next ? "join" : "leave" }),
      });
    } finally {
      setBusy(false);
    }
  }

  if (!g) {
    return (
      <div className="grid h-[70dvh] place-items-center">
        <Loader2 className="animate-spin text-mint" />
      </div>
    );
  }

  return (
    <div className="px-4 pt-3">
      <button onClick={() => router.back()} className="press mb-3 grid size-9 place-items-center rounded-full bg-surface text-ink-soft" style={{ boxShadow: "var(--shadow-card)" }}>
        <ArrowLeft size={18} />
      </button>

      <div className="flex items-start gap-3">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-mint-soft text-mint-deep">
          <UsersRound size={26} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-soft">{g.category}</span>
            {g.womenOnly && <span className="rounded-full bg-rose-soft px-2 py-0.5 text-[10px] font-semibold text-rose">Women only</span>}
          </div>
          <h1 className="mt-1.5 font-display text-[1.5rem] font-semibold leading-tight tracking-tight text-ink">{g.name}</h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-soft">
            <MapPin size={13} className="text-mint-deep" /> {g.neighborhood}
            <span className="text-ink-faint">{`· ${g.memberCount} members`}</span>
          </p>
        </div>
      </div>

      <p className="mt-4 text-[15px] leading-relaxed text-ink">{g.description}</p>

      <button
        onClick={toggle}
        disabled={busy}
        className={`press mt-4 w-full rounded-2xl py-3.5 text-center font-bold disabled:opacity-60 ${
          g.joined ? "border border-mint bg-mint-soft text-mint-deep" : "bg-mint text-white"
        }`}
        style={g.joined ? undefined : { boxShadow: "var(--shadow-mint)" }}
      >
        {g.joined ? (
          <span className="flex items-center justify-center gap-1.5">
            <Check size={17} /> Member
          </span>
        ) : (
          "Join group"
        )}
      </button>

      {(g.cadence || g.sessions.length > 0) && (
        <section className="mt-6">
          <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-ink-faint">Schedule</h2>
          {g.cadence && (
            <div className="mb-2.5 flex items-center gap-2 rounded-2xl bg-mint-soft px-3.5 py-2.5">
              <Repeat size={15} className="shrink-0 text-mint-deep" />
              <p className="text-[13px] font-bold text-mint-deep">Meets {g.cadence}</p>
            </div>
          )}
          {g.sessions.length > 0 ? (
            <div className="space-y-2">
              {g.sessions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => router.push(`/meet/plans/${s.id}`)}
                  className="press flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-mint-deep">
                    <CalendarDays size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[15px] font-semibold text-ink">{s.title}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-ink-soft">
                      <Clock size={11} className="text-mint-deep" /> {s.when}
                      {s.venue ? <span className="truncate text-ink-faint">{` · ${s.venue}`}</span> : null}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="tnum font-display text-lg font-semibold leading-none text-mint-deep">{s.spotsLeft}</p>
                    <p className="text-[9px] font-semibold uppercase tracking-wide text-ink-faint">left</p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-line bg-surface px-3.5 py-3 text-[13px] text-ink-soft">No sessions in the next 4 weeks. Check back soon.</p>
          )}
        </section>
      )}

      <h2 className="mb-2 mt-6 text-[11px] font-bold uppercase tracking-[0.18em] text-ink-faint">Members</h2>
      <div className="grid grid-cols-4 gap-3">
        {g.members.map((m) => (
          <div key={m.id} className="text-center">
            <img src={m.photo} alt={m.name} className="mx-auto size-14 rounded-full border border-line object-cover" />
            <p className="mt-1 truncate text-[11px] font-medium text-ink-soft">{m.name.split(" ")[0]}</p>
            {m.role === "admin" && <p className="text-[9px] font-bold uppercase tracking-wide text-mint-deep">Host</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
