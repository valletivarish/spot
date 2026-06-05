"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import useSWR from "swr";
import { ArrowLeft, Check, RotateCcw, AlertTriangle, ChevronDown, Trash2, Plus, Braces, LayoutList, Store, Phone, MapPin, Ban, Clock, RefreshCw, Megaphone } from "lucide-react";
import { fetcher, apiSend } from "@/lib/client";
import { bizCategory } from "@/lib/marketing";
import { SpotPin } from "@/components/ui/SpotPin";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

type Flag = {
  key: string; label: string; description: string; group: string;
  klass: string; defaultEnabled: boolean;
  rules: { scope: string; value?: string; enabled: boolean; percentage?: number }[];
};
const NS = ["categories", "skillLevels", "filters", "nav", "copy"] as const;
const KLASS_HINT: Record<string, string> = { A: "pure flag", B: "+ config", C: "+ ops", D: "+ content" };

export default function FounderConsole() {
  const [tab, setTab] = useState<"flags" | "config" | "businesses" | "ads">("businesses");
  return (
    <div>
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <Link href="/" className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></Link>
        <span className="flex items-center gap-1.5"><SpotPin size={20} /><span className="font-display text-lg font-extrabold text-ink">Founder Console</span></span>
      </header>

      <div className="flex items-center gap-2 border-b border-amber/30 bg-amber-soft px-4 py-2 text-xs font-semibold text-[#9a5a16]">
        <AlertTriangle size={14} /> You&apos;re editing the live app. Flags and config take effect on next load.
      </div>

      <div className="flex gap-2 px-4 py-3">
        {(["businesses", "ads", "flags", "config"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={cn("rounded-full px-4 py-1.5 text-sm font-bold capitalize", tab === t ? "bg-ink text-paper" : "bg-surface-2 text-ink-soft")}>{t}</button>
        ))}
      </div>

      {tab === "flags" ? <FlagsTab /> : tab === "config" ? <ConfigTab /> : tab === "ads" ? <AdsTab /> : <BusinessesTab />}
    </div>
  );
}

function FlagsTab() {
  const { data, mutate } = useSWR<{ flags: Flag[] }>("/api/founder/flags", fetcher);
  if (!data) return <div className="space-y-2 px-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>;

  const groups = [...new Set(data.flags.map((f) => f.group))];
  async function toggle(f: Flag) {
    await apiSend("/api/founder/flags", "PATCH", { key: f.key, defaultEnabled: !f.defaultEnabled });
    mutate();
  }

  return (
    <div className="px-4 pb-8">
      {groups.map((g) => (
        <div key={g} className="mb-5">
          <h3 className="mb-2 font-display text-xs font-bold uppercase tracking-widest text-ink-faint">{g}</h3>
          <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            {data.flags.filter((f) => f.group === g).map((f, i) => (
              <FlagRow key={f.key} f={f} divider={i > 0} onToggle={() => toggle(f)} onSaveRules={() => mutate()} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function FlagRow({ f, divider, onToggle, onSaveRules }: { f: Flag; divider: boolean; onToggle: () => void; onSaveRules: () => void }) {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState("city");
  const [value, setValue] = useState("");
  const [pct, setPct] = useState(100);

  async function addRule() {
    const rule = { scope, value: value || undefined, enabled: true, percentage: pct < 100 ? pct : undefined };
    await apiSend("/api/founder/flags", "PATCH", { key: f.key, rules: [...f.rules, rule] });
    setValue(""); setPct(100); onSaveRules();
  }
  async function clearRules() {
    await apiSend("/api/founder/flags", "PATCH", { key: f.key, rules: [] });
    onSaveRules();
  }

  return (
    <div className={cn("px-3.5 py-3", divider && "border-t border-line")}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-ink">{f.label}</span>
            <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold text-ink-faint" title={KLASS_HINT[f.klass]}>{f.klass}</span>
            {f.rules.length > 0 && <span className="rounded bg-dusk-soft px-1.5 py-0.5 text-[10px] font-bold text-dusk">{f.rules.length} rule{f.rules.length > 1 ? "s" : ""}</span>}
          </div>
          <p className="mt-0.5 text-xs text-ink-soft">{f.description}</p>
          <button onClick={() => setOpen((o) => !o)} className="mt-1 flex items-center gap-0.5 text-[11px] font-bold text-coral">
            scope <ChevronDown size={12} className={cn(open && "rotate-180")} />
          </button>
        </div>
        <Switch on={f.defaultEnabled} onClick={onToggle} />
      </div>

      {open && (
        <div className="mt-2 rounded-xl bg-surface-2 p-2.5 text-xs">
          {f.rules.length > 0 && (
            <div className="mb-2 space-y-1">
              {f.rules.map((r, i) => (
                <div key={i} className="flex items-center gap-2 text-ink-soft">
                  <span className="font-mono">{r.scope}{r.value ? `=${r.value}` : ""} → {r.percentage != null ? `${r.percentage}%` : r.enabled ? "on" : "off"}</span>
                </div>
              ))}
              <button onClick={clearRules} className="text-[11px] font-bold text-coral-ink">clear rules</button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <select value={scope} onChange={(e) => setScope(e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-1 font-semibold text-ink">
              {["global", "city", "neighborhood", "cohort", "user"].map((s) => <option key={s}>{s}</option>)}
            </select>
            {scope !== "global" && <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="value" className="w-24 rounded-lg border border-line bg-surface px-2 py-1 text-ink" />}
            <input type="number" min={0} max={100} value={pct} onChange={(e) => setPct(Number(e.target.value))} className="w-16 rounded-lg border border-line bg-surface px-2 py-1 text-ink" title="rollout %" />
            <button onClick={addRule} className="rounded-lg bg-ink px-2.5 py-1 font-bold text-paper">add rule</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Switch({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-green" : "bg-line-strong")}>
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

// ---- Structured (form) config editor ----
type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

const humanize = (k: string) =>
  k.replace(/([A-Z])/g, " $1").replace(/[_-]+/g, " ").replace(/^./, (c) => c.toUpperCase()).trim();

function blankLike(sample: Json): Json {
  if (typeof sample === "string") return "";
  if (typeof sample === "number") return 0;
  if (typeof sample === "boolean") return false;
  if (Array.isArray(sample)) return [];
  if (sample && typeof sample === "object") {
    const o: { [k: string]: Json } = {};
    for (const k of Object.keys(sample)) o[k] = blankLike((sample as Record<string, Json>)[k]);
    return o;
  }
  return "";
}

function ValueEditor({ value, onChange, fieldKey }: { value: Json; onChange: (v: Json) => void; fieldKey?: string }) {
  if (typeof value === "boolean") return <Switch on={value} onClick={() => onChange(!value)} />;
  if (typeof value === "number")
    return (
      <input type="number" value={value}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        className="w-24 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm font-semibold text-ink outline-none focus:border-coral" />
    );
  if (typeof value === "string") {
    if (fieldKey && /colou?r/i.test(fieldKey))
      return (
        <span className="flex items-center gap-2">
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)}
            className="size-8 cursor-pointer rounded-lg border border-line bg-surface p-0.5" />
          <input value={value} onChange={(e) => onChange(e.target.value)}
            className="w-24 rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-sm text-ink outline-none focus:border-coral" />
        </span>
      );
    return value.length > 44 ? (
      <textarea value={value} onChange={(e) => onChange(e.target.value)}
        className="min-h-[58px] w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink outline-none focus:border-coral" />
    ) : (
      <input value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full max-w-[240px] rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink outline-none focus:border-coral" />
    );
  }
  if (Array.isArray(value)) return <ArrayEditor arr={value} onChange={onChange} />;
  if (value && typeof value === "object") return <ObjectEditor obj={value as Record<string, Json>} onChange={onChange} />;
  return <span className="text-xs text-ink-faint">, </span>;
}

const isComplex = (v: Json) =>
  (Array.isArray(v) && v.length > 0 && typeof v[0] === "object" && v[0] !== null) ||
  (!!v && typeof v === "object" && !Array.isArray(v));

const HIDDEN_KEYS = new Set(["emoji"]); // vestigial data, app renders SVG glyph icons, never emoji

function ObjectEditor({ obj, onChange, bare }: { obj: Record<string, Json>; onChange: (v: Json) => void; bare?: boolean }) {
  return (
    <div className={cn("space-y-2.5", !bare && "rounded-xl border border-line bg-paper p-3")}>
      {Object.entries(obj).filter(([key]) => !HIDDEN_KEYS.has(key)).map(([key, v]) => {
        const complex = isComplex(v);
        return (
          <div key={key} className={complex ? "" : "flex items-center justify-between gap-3"}>
            <label className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-ink-faint">{humanize(key)}</label>
            <div className={complex ? "mt-1.5" : "shrink-0"}>
              <ValueEditor value={v} fieldKey={key} onChange={(nv) => onChange({ ...obj, [key]: nv })} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ArrayEditor({ arr, onChange }: { arr: Json[]; onChange: (v: Json) => void }) {
  const objItems = arr.length > 0 && typeof arr[0] === "object" && arr[0] !== null;
  return (
    <div className="space-y-2">
      {arr.map((item, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <ValueEditor value={item} onChange={(nv) => onChange(arr.map((x, j) => (j === i ? nv : x)))} />
          </div>
          <button onClick={() => onChange(arr.filter((_, j) => j !== i))} title="Remove"
            className="mt-1 grid size-7 shrink-0 place-items-center rounded-lg bg-surface-2 text-ink-faint hover:text-coral-ink">
            <Trash2 size={14} />
          </button>
        </div>
      ))}
      <button onClick={() => onChange([...arr, blankLike(arr[0] ?? "")])}
        className="flex items-center gap-1 rounded-lg border border-dashed border-line-strong px-2.5 py-1.5 text-xs font-bold text-ink-soft hover:border-coral hover:text-coral">
        <Plus size={13} /> Add {objItems ? "item" : "value"}
      </button>
    </div>
  );
}

function ConfigTab() {
  const [ns, setNs] = useState<(typeof NS)[number]>("categories");
  const { data, mutate } = useSWR<{ data: Json; version: number; overridden: boolean }>(`/api/founder/config?ns=${ns}`, fetcher);
  const [draft, setDraft] = useState<Json | null>(null);
  const [mode, setMode] = useState<"form" | "json">("form");
  const [jsonText, setJsonText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Reset draft when switching namespace; (re)hydrate from server when there's no local draft.
  useEffect(() => { setDraft(null); setMsg(null); }, [ns]);
  useEffect(() => {
    if (draft === null && data) {
      const clone = JSON.parse(JSON.stringify(data.data)) as Json;
      setDraft(clone);
      setJsonText(JSON.stringify(data.data, null, 2));
    }
  }, [data, draft]);

  async function save() {
    setMsg(null);
    let payload: Json | null = draft;
    if (mode === "json") {
      try { payload = JSON.parse(jsonText); } catch { setMsg({ ok: false, text: "Not valid JSON, fix it before saving" }); return; }
    }
    try {
      const r = await apiSend<{ version: number }>("/api/founder/config", "PUT", { ns, data: payload });
      setMsg({ ok: true, text: `Saved as v${r.version}. Live across the app now.` });
      setDraft(null); mutate();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
  }
  async function reset() {
    await apiSend("/api/founder/config", "PUT", { ns, reset: true });
    setDraft(null); setMsg({ ok: true, text: "Reset to default." }); mutate();
  }
  function toJson() { setJsonText(JSON.stringify(draft ?? null, null, 2)); setMode("json"); setMsg(null); }
  function toForm() {
    try { setDraft(JSON.parse(jsonText)); setMode("form"); setMsg(null); }
    catch { setMsg({ ok: false, text: "Fix the JSON before switching back to form" }); }
  }

  return (
    <div className="px-4 pb-10">
      <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
        {NS.map((n) => (
          <button key={n} onClick={() => setNs(n)}
            className={cn("shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold", ns === n ? "bg-coral text-white" : "bg-surface-2 text-ink-soft")}>{n}</button>
        ))}
      </div>

      <div className="mb-3 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          {data?.overridden
            ? <span className="rounded bg-dusk-soft px-2 py-0.5 font-bold text-dusk">overridden · v{data.version}</span>
            : <span className="rounded bg-surface-2 px-2 py-0.5 font-bold text-ink-faint">default</span>}
          <span className="text-ink-faint">Edits apply everywhere, no deploy.</span>
        </div>
        <button onClick={mode === "form" ? toJson : toForm}
          className="flex shrink-0 items-center gap-1 rounded-full border border-line-strong px-2.5 py-1 font-bold text-ink-soft">
          {mode === "form" ? <><Braces size={13} /> Raw JSON</> : <><LayoutList size={13} /> Form</>}
        </button>
      </div>

      {mode === "json" ? (
        <textarea value={jsonText} onChange={(e) => setJsonText(e.target.value)} spellCheck={false}
          className="h-[46vh] w-full rounded-2xl border border-line-strong bg-surface p-3 font-mono text-xs leading-relaxed text-ink outline-none focus:border-coral" />
      ) : draft === null ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : Array.isArray(draft) ? (
        <ValueEditor value={draft} onChange={setDraft} />
      ) : draft && typeof draft === "object" ? (
        <div className="rounded-2xl border border-line bg-surface p-3.5">
          <ObjectEditor obj={draft as Record<string, Json>} onChange={setDraft} bare />
        </div>
      ) : (
        <div className="rounded-2xl border border-line bg-surface p-3.5"><ValueEditor value={draft} onChange={setDraft} /></div>
      )}

      {msg && <p className={cn("mt-2 text-sm font-semibold", msg.ok ? "text-green-ink" : "text-coral-ink")}>{msg.text}</p>}
      <div className="mt-3 flex gap-2">
        <Button onClick={save}><Check size={16} /> Save &amp; apply</Button>
        <Button variant="secondary" onClick={reset}><RotateCcw size={16} /> Reset</Button>
      </div>
    </div>
  );
}

// ---- Business approval queue (the money-control gate) ----
const BIZ_STATUSES = ["pending", "approved", "rejected", "suspended", "all"] as const;
type BizRow = {
  id: string; name: string; bizType: string; status: string; neighborhood: string; city: string;
  address?: string; contactName?: string; contactPhone?: string; gstin?: string; rejectionReason?: string;
  owner?: { name: string; username: string } | null; appliedAt?: string | null;
};
const STATUS_PILL: Record<string, string> = {
  pending: "bg-amber-soft text-[#9a5a16]",
  approved: "bg-green-soft text-green-ink",
  rejected: "bg-coral-soft text-coral-ink",
  suspended: "bg-surface-2 text-ink-soft",
};
const ACTIONS: Record<string, { action: string; label: string; icon: typeof Check; tone: string }[]> = {
  pending: [
    { action: "approve", label: "Approve", icon: Check, tone: "bg-green text-white" },
    { action: "reject", label: "Reject", icon: Ban, tone: "bg-surface-2 text-coral-ink" },
  ],
  approved: [{ action: "suspend", label: "Suspend", icon: Ban, tone: "bg-surface-2 text-ink-soft" }],
  rejected: [{ action: "approve", label: "Approve", icon: Check, tone: "bg-green text-white" }],
  suspended: [{ action: "restore", label: "Restore", icon: RefreshCw, tone: "bg-green text-white" }],
};

function BusinessesTab() {
  const [status, setStatus] = useState<(typeof BIZ_STATUSES)[number]>("pending");
  const { data, mutate } = useSWR<{ counts: Record<string, number>; businesses: BizRow[] }>(
    `/api/founder/businesses?status=${status}`, fetcher
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  async function review(id: string, action: string) {
    let reason: string | undefined;
    if (action === "reject") {
      reason = window.prompt("Reason for rejection (the owner sees this so they can fix and resubmit):")?.trim() || undefined;
      if (!reason) return;
    }
    setBusyId(id);
    try { await apiSend(`/api/founder/businesses/${id}/review`, "POST", { action, reason }); await mutate(); }
    finally { setBusyId(null); }
  }

  return (
    <div className="px-4 pb-10">
      <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
        {BIZ_STATUSES.map((s) => (
          <button key={s} onClick={() => setStatus(s)}
            className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold capitalize", status === s ? "bg-coral text-white" : "bg-surface-2 text-ink-soft")}>
            {s}
            {data?.counts && s !== "all" && data.counts[s] > 0 && (
              <span className={cn("rounded-full px-1.5 text-[11px] font-bold", status === s ? "bg-white/25 text-white" : "bg-paper text-ink-faint")}>{data.counts[s]}</span>
            )}
          </button>
        ))}
      </div>

      {!data ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32 w-full" />)}</div>
      ) : data.businesses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong p-6 text-center">
          <Clock size={26} className="mx-auto text-ink-faint" />
          <p className="mt-2 text-sm font-semibold text-ink">Nothing {status === "all" ? "here" : status}</p>
          <p className="mt-0.5 text-xs text-ink-soft">New business registrations land here for your approval.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {data.businesses.map((b) => {
            const cat = bizCategory(b.bizType);
            const actions = ACTIONS[b.status] ?? [];
            return (
              <div key={b.id} className="rounded-2xl border border-line bg-surface p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-coral-soft text-coral-ink"><Store size={16} /></span>
                    <div className="min-w-0">
                      <p className="font-display font-bold leading-tight text-ink">{b.name}</p>
                      <p className="text-xs text-ink-soft">{cat?.label ?? b.bizType} · {b.neighborhood || b.city || "—"}</p>
                    </div>
                  </div>
                  <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold capitalize", STATUS_PILL[b.status] ?? "bg-surface-2 text-ink-soft")}>{b.status}</span>
                </div>

                <div className="mt-2.5 space-y-1 text-xs text-ink-soft">
                  <p className="flex items-center gap-1.5"><Phone size={12} className="text-ink-faint" /> {b.contactName ?? "—"}{b.contactPhone ? ` · ${b.contactPhone}` : ""}</p>
                  {b.address && <p className="flex items-center gap-1.5"><MapPin size={12} className="text-ink-faint" /> {b.address}</p>}
                  {b.gstin && <p className="font-mono text-[11px] tracking-wide text-ink-faint">GSTIN {b.gstin}</p>}
                  {b.owner && <p className="text-ink-faint">Applicant @{b.owner.username}{b.appliedAt ? ` · ${new Date(b.appliedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}</p>}
                  {b.status === "rejected" && b.rejectionReason && <p className="rounded-lg bg-coral-soft/60 px-2 py-1 font-semibold text-coral-ink">Rejected: {b.rejectionReason}</p>}
                </div>

                {actions.length > 0 && (
                  <div className="mt-3 flex gap-2">
                    {actions.map((a) => {
                      const Icon = a.icon;
                      return (
                        <button key={a.action} disabled={busyId === b.id} onClick={() => review(b.id, a.action)}
                          className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold disabled:opacity-60", a.tone)}>
                          <Icon size={15} /> {a.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---- Ad review queue (Spot Ads) ----
const AD_STATUSES = ["pending", "active", "paused", "rejected", "all"] as const;
type AdRow = { id: string; headline: string; body?: string; status: string; placements: string[]; rate: number; budget: number; business: string; neighborhood: string; rejectionReason?: string };
const AD_PILL: Record<string, string> = { pending: "bg-amber-soft text-[#9a5a16]", active: "bg-green-soft text-green-ink", paused: "bg-surface-2 text-ink-soft", rejected: "bg-coral-soft text-coral-ink" };
const AD_ACTIONS: Record<string, { action: string; label: string; icon: typeof Check; tone: string }[]> = {
  pending: [{ action: "approve", label: "Approve", icon: Check, tone: "bg-green text-white" }, { action: "reject", label: "Reject", icon: Ban, tone: "bg-surface-2 text-coral-ink" }],
  active: [{ action: "pause", label: "Pause", icon: Ban, tone: "bg-surface-2 text-ink-soft" }],
  paused: [{ action: "resume", label: "Resume", icon: RefreshCw, tone: "bg-green text-white" }],
  rejected: [{ action: "approve", label: "Approve", icon: Check, tone: "bg-green text-white" }],
};

function AdsTab() {
  const [status, setStatus] = useState<(typeof AD_STATUSES)[number]>("pending");
  const { data, mutate } = useSWR<{ counts: Record<string, number>; ads: AdRow[] }>(`/api/founder/ads?status=${status}`, fetcher);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function review(id: string, action: string) {
    let reason: string | undefined;
    if (action === "reject") { reason = window.prompt("Reason for rejection (the advertiser sees this):")?.trim() || undefined; if (!reason) return; }
    setBusyId(id);
    try { await apiSend(`/api/founder/ads/${id}/review`, "POST", { action, reason }); await mutate(); }
    finally { setBusyId(null); }
  }

  return (
    <div className="px-4 pb-10">
      <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
        {AD_STATUSES.map((s) => (
          <button key={s} onClick={() => setStatus(s)}
            className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold capitalize", status === s ? "bg-coral text-white" : "bg-surface-2 text-ink-soft")}>
            {s}{data?.counts && s !== "all" && data.counts[s] > 0 && (
              <span className={cn("rounded-full px-1.5 text-[11px] font-bold", status === s ? "bg-white/25 text-white" : "bg-paper text-ink-faint")}>{data.counts[s]}</span>)}
          </button>
        ))}
      </div>
      {!data ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
      ) : data.ads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong p-6 text-center">
          <Megaphone size={26} className="mx-auto text-ink-faint" />
          <p className="mt-2 text-sm font-semibold text-ink">Nothing {status === "all" ? "here" : status}</p>
          <p className="mt-0.5 text-xs text-ink-soft">Ads submitted by businesses land here for review (when Spot Ads is on).</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {data.ads.map((a) => {
            const actions = AD_ACTIONS[a.status] ?? [];
            return (
              <div key={a.id} className="rounded-2xl border border-line bg-surface p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display font-bold leading-tight text-ink">{a.headline}</p>
                    {a.body && <p className="line-clamp-1 text-xs text-ink-soft">{a.body}</p>}
                    <p className="mt-0.5 text-xs text-ink-faint">{a.business} · {a.neighborhood} · {a.placements.join(", ")} · ₹{a.rate}/tap · ₹{a.budget} budget</p>
                  </div>
                  <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold capitalize", AD_PILL[a.status] ?? "bg-surface-2 text-ink-soft")}>{a.status}</span>
                </div>
                {a.status === "rejected" && a.rejectionReason && <p className="mt-2 rounded-lg bg-coral-soft/60 px-2 py-1 text-xs font-semibold text-coral-ink">{a.rejectionReason}</p>}
                {actions.length > 0 && (
                  <div className="mt-3 flex gap-2">
                    {actions.map((ac) => { const Icon = ac.icon; return (
                      <button key={ac.action} disabled={busyId === a.id} onClick={() => review(a.id, ac.action)}
                        className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold disabled:opacity-60", ac.tone)}>
                        <Icon size={15} /> {ac.label}
                      </button>); })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
