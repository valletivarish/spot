"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { fetcher } from "@/lib/client";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import type { ActivityDTO, GroupDTO, VibeDTO, UserDTO } from "@/lib/dto";
import { ActivityCard } from "@/components/ActivityCard";
import { GroupCard } from "@/components/GroupCard";
import { Avatar } from "@/components/ui/Avatar";
import { Tag } from "@/components/ui/Tag";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);
const PROMPTS = [
  { intent: "people", label: "Find people near me" },
  { intent: "plan", label: "Suggest a plan nearby" },
  { intent: "vibes", label: "Show live vibes" },
  { intent: "groups", label: "Recommend groups to join" },
];

type Result = { intent: string; people?: (UserDTO & { shared?: number })[]; activities?: ActivityDTO[]; groups?: GroupDTO[]; vibes?: VibeDTO[] };

export default function ScoutPage() {
  const router = useRouter();
  const [res, setRes] = useState<Result | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(intent: string) {
    setActive(intent); setBusy(true); setRes(null);
    try { setRes(await fetcher(`/api/scout?intent=${intent}`)); } finally { setBusy(false); }
  }

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur-xl">
        <button onClick={() => router.back()} className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></button>
        <span className="flex items-center gap-1.5"><Sparkles size={18} className="text-coral" /><span className="font-display text-lg font-extrabold text-ink">Scout</span></span>
      </header>

      <div className="px-4 pt-5 text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-coral-soft"><Sparkles size={26} className="text-coral" /></div>
        <h1 className="mt-3 font-display text-xl font-extrabold text-ink">What can I find for you?</h1>
        <p className="mt-1 text-sm text-ink-soft">People, plans, groups and vibes around you.</p>
      </div>

      <div className="mt-5 flex flex-col gap-2 px-4">
        {PROMPTS.map((p) => (
          <button key={p.intent} onClick={() => run(p.intent)}
            className={`rounded-2xl border px-4 py-3 text-left text-sm font-semibold ${active === p.intent ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink"}`}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="mt-5 px-4">
        {busy && <div className="flex justify-center py-8"><Loader2 className="animate-spin text-coral" /></div>}
        {res?.people && (
          <div className="space-y-2">
            {res.people.map((u) => (
              <Link key={u.id} href={`/u/${u.username}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
                <Avatar name={u.name} seed={u.avatarSeed} size={44} verified={u.verification !== "none"} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink">{u.name}</p>
                  <p className="text-xs text-ink-soft">{u.neighborhood} · {u.interests.slice(0, 3).map((i) => catOf(i)?.emoji).join(" ")}</p>
                </div>
                {!!u.shared && <Tag tone="green">{u.shared} shared</Tag>}
              </Link>
            ))}
          </div>
        )}
        {res?.activities && <div className="space-y-3">{res.activities.map((a) => <ActivityCard key={a.id} activity={a} category={catOf(a.category)} />)}</div>}
        {res?.groups && <div className="space-y-3">{res.groups.map((g) => <GroupCard key={g.id} group={g} category={catOf(g.category)} />)}</div>}
        {res?.vibes && (
          <div className="grid grid-cols-2 gap-3">
            {res.vibes.map((v) => (
              <Link key={v.id} href={`/vibes/${v.id}`} className="rounded-2xl border border-line bg-surface p-3">
                <span className="text-2xl">{v.emoji}</span>
                <p className="mt-1 line-clamp-2 text-sm font-semibold text-ink">{v.title}</p>
                <p className="text-xs text-ink-faint">{v.participantCount} vibing</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
