"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { animate, motion, AnimatePresence, LayoutGroup, useReducedMotion, useMotionValue, useTransform } from "framer-motion";
import { ShieldCheck, Check, X, Pause, Play, Wallet, Loader2 } from "lucide-react";
import { Skeleton, CardSkeleton } from "@/components/Skeleton";

type Ad = {
  id: string;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  status: string;
  rateCents: number;
  budgetCents: number;
  spentCents: number;
  clicks: number;
  city: string;
  neighborhood: string;
  business: string;
  businessId?: string;
};

const STATUS_TONE: Record<string, string> = {
  pending: "bg-ember/20 text-ember",
  active: "bg-mint-soft text-mint",
  paused: "bg-surface-2 text-ink-soft",
  rejected: "bg-rose-soft text-rose",
  ended: "bg-surface-2 text-ink-faint",
};

const rupees = (c: number) => `Rs ${(c / 100).toLocaleString("en-IN")}`;

const EASE = [0.16, 1, 0.3, 1] as const;

// Counts from the last shown value to the new one; renders through format().
function CountUp({ value, format = String }: { value: number; format?: (n: number) => string }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (n) => format(Math.round(n)));
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) { mv.set(value); return; }
    const c = animate(mv, value, { duration: 0.8, ease: EASE });
    return () => c.stop();
  }, [mv, value, reduce]);
  return <motion.span className="tnum">{text}</motion.span>;
}

type Biz = { id: string; name: string; walletBalanceCents: number };
type Application = { id: string; name: string; kind: string; where: string; contact: string; proof: string; reach: string; about: string };

export default function FounderAds() {
  const [ads, setAds] = useState<Ad[] | null>(null);
  const [apps, setApps] = useState<Application[]>([]);
  const [bizs, setBizs] = useState<Biz[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    fetch("/api/founder/ads")
      .then((r) => (r.status === 403 ? Promise.reject("forbidden") : r.ok ? r.json() : Promise.reject("failed")))
      .then((d) => {
        setAds(d.ads ?? []);
        setBizs(d.businesses ?? []);
      })
      // only a real 403 means "not a founder"; a dropped connection keeps what is on screen
      .catch((e) => (e === "forbidden" ? setForbidden(true) : setErr("Couldn't refresh the list. Check your connection.")));
    fetch("/api/founder/businesses").then((r) => (r.ok ? r.json() : null)).then((d) => d && setApps(d.applications ?? [])).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  // one request per row at a time, so a double tap can't approve then reject
  const working = useRef(new Set<string>());
  const [busyKey, setBusyKey] = useState("");

  async function post(url: string, data: object) {
    setErr("");
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) }).catch(() => null);
    if (r?.ok) return true;
    setErr((await r?.json().catch(() => null))?.error ?? (r ? "That didn't go through. Try again" : "No connection. Check your internet and try again"));
    return false;
  }

  async function act(adId: string, action: string) {
    if (working.current.has(adId)) return;
    working.current.add(adId);
    setBusyKey(adId);
    const before = ads?.find((a) => a.id === adId)?.status;
    setAds((cur) => cur?.map((a) => (a.id === adId ? { ...a, status: action === "approve" ? "active" : action === "reject" ? "rejected" : action === "pause" ? "paused" : "active" } : a)) ?? cur);
    const ok = await post("/api/founder/ads", { adId, action });
    // put the old status back, then re-read what is really saved
    if (!ok && before) {
      setAds((cur) => cur?.map((a) => (a.id === adId ? { ...a, status: before } : a)) ?? cur);
      load();
    }
    working.current.delete(adId);
    setBusyKey("");
  }

  const [approved, setApproved] = useState<{ id: string; name: string }[]>([]);
  async function review(bizId: string, action: "approve" | "reject") {
    if (working.current.has(bizId)) return;
    const reason = action === "reject" ? window.prompt("Why? (shown to the business)") : "";
    if (reason === null) return; // cancelled, so nothing is rejected
    working.current.add(bizId);
    setBusyKey(bizId);
    const row = apps.find((a) => a.id === bizId);
    const at = apps.findIndex((a) => a.id === bizId);
    setApps((cur) => cur.filter((a) => a.id !== bizId));
    const ok = await post("/api/founder/businesses", { bizId, action, reason });
    if (!ok && row) {
      setApps((cur) => (cur.some((a) => a.id === bizId) ? cur : [...cur.slice(0, at), row, ...cur.slice(at)]));
      load();
    }
    if (ok && row && action === "approve") setApproved((cur) => [...cur, { id: row.id, name: row.name }]);
    working.current.delete(bizId);
    setBusyKey("");
  }

  if (forbidden) {
    return <main className="grid h-dvh place-items-center px-8 text-center"><h1 className="text-[16px] font-semibold text-ink-soft">Founder access only.</h1></main>;
  }
  if (!ads) {
    return (
      <main role="status" aria-label="Loading" className="min-h-dvh px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <Skeleton className="size-9 rounded-2xl" />
          <div className="space-y-1.5"><Skeleton className="h-6 w-32" /><Skeleton className="h-3 w-48" /></div>
        </div>
        <Skeleton className="mt-5 h-[68px] w-full rounded-3xl" />
        <Skeleton className="mb-2 mt-6 h-3 w-16" />
        <div className="space-y-3"><CardSkeleton /><CardSkeleton /><CardSkeleton /></div>
      </main>
    );
  }

  const pending = ads.filter((a) => a.status === "pending");
  const rest = ads.filter((a) => a.status !== "pending");
  const live = ads.filter((a) => a.status === "active").length;
  const clicks = ads.reduce((n, a) => n + a.clicks, 0);
  const spent = ads.reduce((n, a) => n + a.spentCents, 0);

  return (
    <main className="min-h-dvh px-4 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="rise flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-2xl bg-ember/20 text-ember"><ShieldCheck size={18} /></span>
        <div>
          <h1 className="font-display text-2xl font-semibold leading-none text-ink">Ad review</h1>
          <p className="text-[13px] text-ink-soft">Approve what your community sees.</p>
        </div>
      </header>
      {err && <p role="alert" className="mt-4 text-[14px] font-semibold text-rose">{err}</p>}

      <div className="stagger mt-5 grid grid-cols-3 divide-x divide-line rounded-3xl border border-line bg-surface py-3" style={{ boxShadow: "var(--shadow-card)" }}>
        {[
          { label: "Live", node: <CountUp value={live} /> },
          { label: "Clicks", node: <CountUp value={clicks} /> },
          { label: "Spent", node: <CountUp value={spent} format={rupees} /> },
        ].map((k) => (
          <div key={k.label} className="px-3 text-center">
            <p className="font-display text-xl font-semibold text-ink">{k.node}</p>
            <p className="text-[13px] font-semibold text-ink-faint">{k.label}</p>
          </div>
        ))}
      </div>

      {apps.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 text-[13px] font-semibold text-ember">Businesses to call ({apps.length})</h2>
          <div className="space-y-3">
            {apps.map((a) => (
              <div key={a.id} className="rounded-3xl border border-line bg-surface p-4">
                <p className="font-display text-[17px] font-semibold text-ink">{a.name} <span className="text-[12.5px] font-medium text-ink-faint">· {a.kind}{a.reach ? ` · wants ${a.reach}` : ""}</span></p>
                <p className="mt-1 text-[13px] text-ink-soft">{a.where}</p>
                <p className="mt-1 text-[13px] font-semibold text-ink">{a.contact}</p>
                <p className="mt-1 break-all text-[12.5px] text-ink-soft">{a.proof}</p>
                {a.about && <p className="mt-1 text-[12.5px] italic text-ink-faint">{a.about}</p>}
                <div className="mt-3 flex gap-2">
                  <button onClick={() => review(a.id, "approve")} disabled={busyKey === a.id} className="press disabled:opacity-60 flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-mint py-2.5 text-[13px] font-semibold text-[#07130d]"><Check size={15} /> Called, approve</button>
                  <button onClick={() => review(a.id, "reject")} disabled={busyKey === a.id} className="press disabled:opacity-60 flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line-strong py-2.5 text-[13px] font-semibold text-ink-soft"><X size={15} /> Reject</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <WalletCredit
        businesses={[...new Map([...approved.map((b) => ({ ...b, walletBalanceCents: 0 })), ...bizs].map((b) => [b.id, b])).values()]}
        onBalance={(id, cents) => setBizs((cur) => (cur.some((b) => b.id === id) ? cur.map((b) => (b.id === id ? { ...b, walletBalanceCents: cents } : b)) : cur))}
      />

      <LayoutGroup>
      <AnimatePresence initial={false}>
      {pending.length > 0 && (
        <motion.section key="pending" layout exit={{ opacity: 0, transition: { duration: 0.15 } }} className="mt-5">
          <h2 className="mb-2 text-[13px] font-semibold text-ember">Pending (<CountUp value={pending.length} />)</h2>
          <div className="stagger space-y-3">
            {pending.map((a) => (
              <AdRow key={a.id} ad={a}>
                <button onClick={() => act(a.id, "approve")} disabled={busyKey === a.id} className="press disabled:opacity-60 flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-mint py-2.5 text-[13px] font-semibold text-[#07130d]"><Check size={15} /> Approve</button>
                <button onClick={() => act(a.id, "reject")} disabled={busyKey === a.id} className="press disabled:opacity-60 flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line-strong py-2.5 text-[13px] font-semibold text-ink-soft"><X size={15} /> Reject</button>
              </AdRow>
            ))}
          </div>
        </motion.section>
      )}
      </AnimatePresence>

      <motion.section layout="position" className="mt-6">
        <h2 className="mb-2 text-[13px] font-semibold text-ink-faint">All ads</h2>
        <div className="stagger space-y-3">
          {rest.map((a) => (
            <AdRow key={a.id} ad={a}>
              {a.status === "active" ? (
                <button onClick={() => act(a.id, "pause")} disabled={busyKey === a.id} className="press disabled:opacity-60 flex items-center gap-1.5 rounded-xl border border-line-strong px-3 py-2 text-[12px] font-semibold text-ink-soft"><Pause size={14} /> Pause</button>
              ) : a.status === "paused" ? (
                <button onClick={() => act(a.id, "resume")} disabled={busyKey === a.id} className="press disabled:opacity-60 flex items-center gap-1.5 rounded-xl bg-mint px-3 py-2 text-[12px] font-semibold text-[#07130d]"><Play size={14} /> Resume</button>
              ) : null}
            </AdRow>
          ))}
        </div>
      </motion.section>
      </LayoutGroup>
    </main>
  );
}

function AdRow({ ad, children }: { ad: Ad; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-line bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-[15px] font-semibold text-ink">{ad.headline}</p>
          <p className="mt-0.5 text-[12px] text-ink-soft">{ad.business} · {ad.city}{ad.neighborhood ? `, ${ad.neighborhood}` : ""}</p>
        </div>
        <span className="relative inline-grid shrink-0">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={ad.status}
              initial={{ opacity: 0, scale: 0.9, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -4, transition: { duration: 0.12 } }}
              transition={{ type: "spring", duration: 0.35, bounce: 0.25 }}
              className={`rounded-full px-2 py-0.5 text-[12px] font-semibold capitalize ${STATUS_TONE[ad.status] ?? "bg-surface-2 text-ink-soft"}`}
            >
              {ad.status}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
      <p className="mt-1.5 text-[13px] text-ink-soft">{ad.body}</p>
      <p className="mt-1.5 break-all text-[12.5px] text-ink-soft">
        <span className="font-semibold text-ink">{ad.ctaLabel}</span> opens{" "}
        <a href={ad.ctaHref} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{ad.ctaHref}</a>
      </p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-faint">
        <span className="tnum">{rupees(ad.rateCents)}/click</span>
        <span className="tnum">{rupees(ad.spentCents)} / {rupees(ad.budgetCents)} spent</span>
        <span className="tnum">{ad.clicks} {ad.clicks === 1 ? "click" : "clicks"}</span>
      </div>
      {children && <div className="mt-3 flex gap-2">{children}</div>}
    </div>
  );
}

// Records money the founder already received outside the app (cash, bank transfer, UPI). It takes no payment.
function WalletCredit({ businesses, onBalance }: { businesses: Biz[]; onBalance: (id: string, cents: number) => void }) {
  const [open, setOpen] = useState(false);
  const [biz, setBiz] = useState("");
  const [rupeesIn, setRupeesIn] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!businesses.length) return null;
  const amount = Number(rupeesIn);
  const valid = Boolean(biz) && Number.isInteger(amount) && amount >= 1 && amount <= 100000;
  const picked = businesses.find((b) => b.id === biz);
  const name = picked?.name ?? "";

  async function add() {
    if (busy || !valid) return;
    setBusy(true);
    setMsg(null);
    const r = await fetch("/api/founder/businesses", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: biz, action: "credit", rupees: amount, note: note.trim() || undefined }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (!r?.ok) return setMsg({ ok: false, text: d?.error ?? (r ? "That didn't go through. Nothing was added." : "No connection. Nothing was added.") });
    if (typeof d?.walletBalanceCents === "number") onBalance(biz, d.walletBalanceCents);
    setMsg({ ok: true, text: `Added Rs ${amount.toLocaleString("en-IN")} to ${name}.${typeof d?.walletBalanceCents === "number" ? ` Wallet now ${rupees(d.walletBalanceCents)}.` : ""}` });
    setRupeesIn("");
    setNote("");
  }

  return (
    <section className="mt-5 rounded-3xl border border-line bg-surface p-4">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="press flex w-full items-center gap-2 text-left">
        <span className="grid size-8 place-items-center rounded-xl bg-mint-soft text-mint"><Wallet size={16} /></span>
        <span className="flex-1 text-[15px] font-semibold text-ink">Add wallet credit</span>
      </button>
      {open && (
        <div className="mt-3 space-y-2.5">
          <p className="text-[12.5px] text-ink-soft">Use this only after you have received the money outside the app. It records the payment and adds the credit. It does not charge anyone.</p>
          <label className="block text-[12.5px] font-semibold text-ink-faint" htmlFor="credit-biz">Business</label>
          <select id="credit-biz" value={biz} onChange={(e) => setBiz(e.target.value)} className="h-11 w-full rounded-xl border border-line-strong bg-bg-2 px-3 text-[16px] text-ink">
            <option value="">Choose a business</option>
            {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          {picked && <p className="tnum text-[13px] text-ink-soft">Wallet now {rupees(picked.walletBalanceCents)}</p>}
          <label className="block text-[12.5px] font-semibold text-ink-faint" htmlFor="credit-rs">Amount received (rupees, 1 to 1,00,000)</label>
          <input id="credit-rs" inputMode="numeric" value={rupeesIn} onChange={(e) => setRupeesIn(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="500" className="h-11 w-full rounded-xl border border-line-strong bg-bg-2 px-3 text-[16px] text-ink outline-none focus:border-mint" />
          <label className="block text-[12.5px] font-semibold text-ink-faint" htmlFor="credit-note">Note (optional)</label>
          <input id="credit-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="UPI, 12 Dec" className="h-11 w-full rounded-xl border border-line-strong bg-bg-2 px-3 text-[16px] text-ink outline-none focus:border-mint" />
          {msg && <p role={msg.ok ? "status" : "alert"} className={`text-[13px] font-semibold ${msg.ok ? "text-mint" : "text-rose"}`}>{msg.text}</p>}
          <button onClick={add} disabled={!valid || busy} className="press flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-mint text-[14px] font-semibold text-[#07130d] disabled:opacity-50">
            {busy && <Loader2 size={16} className="animate-spin" />} {valid ? `Add Rs ${amount.toLocaleString("en-IN")} to ${name}` : "Add credit"}
          </button>
        </div>
      )}
    </section>
  );
}
