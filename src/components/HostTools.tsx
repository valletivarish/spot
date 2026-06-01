"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, CopyPlus, ClipboardCheck, Loader2, Wrench } from "lucide-react";
import { apiPost } from "@/lib/client";
import type { ActivityDTO } from "@/lib/dto";
import { Avatar } from "./ui/Avatar";
import { cn } from "@/lib/utils";

export function HostTools({ activity, onChange }: { activity: ActivityDTO; onChange: () => void }) {
  const router = useRouter();
  const attendees = activity.attendees ?? [];
  const [busy, setBusy] = useState<string | null>(null);
  const [markOpen, setMarkOpen] = useState(false);
  const [showed, setShowed] = useState<Set<string>>(new Set(attendees.map((a) => a.id)));
  const [msg, setMsg] = useState<string | null>(null);

  async function broadcast(action: "confirm" | "cancel") {
    setBusy(action); setMsg(null);
    try {
      const r = await apiPost<{ notified: number }>(`/api/activities/${activity.id}/broadcast`, { action });
      setMsg(action === "cancel" ? "Attendees notified of cancellation." : `Confirmed to ${r.notified} attendees.`);
      onChange();
    } catch { /* ignore */ } finally { setBusy(null); }
  }
  async function repeat() {
    setBusy("repeat");
    try { const r = await apiPost<{ id: string }>(`/api/activities/${activity.id}/duplicate`); router.push(`/spots/${r.id}`); }
    catch { setBusy(null); }
  }
  async function submitAttendance() {
    setBusy("att");
    try { await apiPost(`/api/activities/${activity.id}/attendance`, { showedIds: [...showed] }); setMsg("Attendance saved — reputations updated."); setMarkOpen(false); onChange(); }
    catch { /* ignore */ } finally { setBusy(null); }
  }
  const toggle = (id: string) => setShowed((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const btn = "flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold disabled:opacity-50";

  return (
    <div className="mt-5 rounded-2xl border border-dusk/30 bg-dusk-soft/50 p-4">
      <h2 className="mb-2.5 flex items-center gap-1.5 font-display text-sm font-bold text-ink"><Wrench size={15} className="text-dusk" /> Host tools</h2>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => broadcast("confirm")} disabled={!!busy} className={cn(btn, "bg-green text-white")}>
          {busy === "confirm" ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />} Confirm
        </button>
        <button onClick={() => broadcast("cancel")} disabled={!!busy} className={cn(btn, "border border-line-strong text-ink")}>
          <XCircle size={15} /> Cancel
        </button>
        <button onClick={() => setMarkOpen((o) => !o)} className={cn(btn, "border border-line-strong text-ink")}>
          <ClipboardCheck size={15} /> Who showed
        </button>
        <button onClick={repeat} disabled={!!busy} className={cn(btn, "border border-line-strong text-ink")}>
          {busy === "repeat" ? <Loader2 size={15} className="animate-spin" /> : <CopyPlus size={15} />} Repeat +7d
        </button>
      </div>
      {msg && <p className="mt-2 text-xs font-semibold text-green-ink">{msg}</p>}
      {markOpen && (
        <div className="mt-3 space-y-1.5">
          {attendees.map((u) => (
            <button key={u.id} onClick={() => toggle(u.id)} className="flex w-full items-center gap-2 rounded-xl bg-surface px-2 py-1.5 text-left">
              <Avatar name={u.name} seed={u.avatarSeed} size={28} />
              <span className="flex-1 text-sm font-semibold text-ink">{u.name}</span>
              <span className={cn("grid size-5 place-items-center rounded-full", showed.has(u.id) ? "bg-green text-white" : "border border-line-strong text-transparent")}><CheckCircle2 size={12} /></span>
            </button>
          ))}
          <button onClick={submitAttendance} disabled={busy === "att"} className="mt-1 w-full rounded-xl bg-ink py-2.5 text-sm font-bold text-paper disabled:opacity-50">Save attendance</button>
        </div>
      )}
    </div>
  );
}
