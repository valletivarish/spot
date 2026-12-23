"use client";

import { useEffect, useState, useCallback } from "react";
import { animate, motion, AnimatePresence, LayoutGroup, useReducedMotion, useMotionValue, useTransform } from "framer-motion";
import { ShieldCheck, Check, X, Pause, Play } from "lucide-react";
import { Skeleton, CardSkeleton } from "@/components/Skeleton";

type Ad = {
  id: string;
  headline: string;
  body: string;
  status: string;
  rateCents: number;
  budgetCents: number;
  spentCents: number;
  clicks: number;
  city: string;
  neighborhood: string;
  business: string;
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

type Application = { id: string; name: string; kind: string; where: string; contact: string; proof: string; reach: string; about: string };

export default function FounderAds() {
  const [ads, setAds] = useState<Ad[] | null>(null);
  const [apps, setApps] = useState<Application[]>([]);
  const [forbidden, setForbidden] = useState(false);

  const load = useCallback(() => {
    fetch("/api/founder/ads")
      .then((r) => (r.status === 403 ? Promise.reject("forbidden") : r.json()))
      .then((d) => setAds(d.ads ?? []))
      .catch(() => setForbidden(true));
    fetch("/api/founder/businesses").then((r) => (r.ok ? r.json() : { applications: [] })).then((d) => setApps(d.applications ?? [])).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(adId: string, action: string) {
    setAds((cur) => cur?.map((a) => (a.id === adId ? { ...a, status: action === "approve" ? "active" : action === "reject" ? "rejected" : action === "pause" ? "paused" : "active" } : a)) ?? cur);
    await fetch("/api/founder/ads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ adId, action }) }).catch(() => {});
  }

  async function review(bizId: string, action: "approve" | "reject") {
    const reason = action === "reject" ? window.prompt("Why? (shown to the business)") ?? "" : "";
    setApps((cur) => cur.filter((a) => a.id !== bizId));
    await fetch("/api/founder/businesses", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ bizId, action, reason }) }).catch(() => {});
  }

  if (forbidden) {
    return <div className="grid h-dvh place-items-center px-8 text-center text-ink-soft">Founder access only.</div>;
  }
  if (!ads) {
    return (
      <div role="status" aria-label="Loading" className="min-h-dvh px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <Skeleton className="size-9 rounded-2xl" />
          <div className="space-y-1.5"><Skeleton className="h-6 w-32" /><Skeleton className="h-3 w-48" /></div>
        </div>
        <Skeleton className="mt-5 h-[68px] w-full rounded-3xl" />
        <Skeleton className="mb-2 mt-6 h-3 w-16" />
        <div className="space-y-3"><CardSkeleton /><CardSkeleton /><CardSkeleton /></div>
      </div>
    );
  }

  const pending = ads.filter((a) => a.status === "pending");
  const rest = ads.filter((a) => a.status !== "pending");
  const live = ads.filter((a) => a.status === "active").length;
  const clicks = ads.reduce((n, a) => n + a.clicks, 0);
  const spent = ads.reduce((n, a) => n + a.spentCents, 0);

  return (
    <div className="min-h-dvh px-4 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <header className="rise flex items-center gap-2">
        <span className="grid size-9 place-items-center rounded-2xl bg-ember/20 text-ember"><ShieldCheck size={18} /></span>
        <div>
          <h1 className="font-display text-2xl font-semibold leading-none text-ink">Ad review</h1>
          <p className="text-[13px] text-ink-soft">Approve what your community sees.</p>
        </div>
      </header>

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
                  <button onClick={() => review(a.id, "approve")} className="press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-mint py-2.5 text-[13px] font-semibold text-white"><Check size={15} /> Called, approve</button>
                  <button onClick={() => review(a.id, "reject")} className="press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line-strong py-2.5 text-[13px] font-semibold text-ink-soft"><X size={15} /> Reject</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <LayoutGroup>
      <AnimatePresence initial={false}>
      {pending.length > 0 && (
        <motion.section key="pending" layout exit={{ opacity: 0, transition: { duration: 0.15 } }} className="mt-5">
          <h2 className="mb-2 text-[13px] font-semibold text-ember">Pending (<CountUp value={pending.length} />)</h2>
          <div className="stagger space-y-3">
            {pending.map((a) => (
              <AdRow key={a.id} ad={a}>
                <button onClick={() => act(a.id, "approve")} className="press flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-mint py-2.5 text-[13px] font-semibold text-white"><Check size={15} /> Approve</button>
                <button onClick={() => act(a.id, "reject")} className="press flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line-strong py-2.5 text-[13px] font-semibold text-ink-soft"><X size={15} /> Reject</button>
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
                <button onClick={() => act(a.id, "pause")} className="press flex items-center gap-1.5 rounded-xl border border-line-strong px-3 py-2 text-[12px] font-semibold text-ink-soft"><Pause size={14} /> Pause</button>
              ) : a.status === "paused" ? (
                <button onClick={() => act(a.id, "resume")} className="press flex items-center gap-1.5 rounded-xl bg-mint px-3 py-2 text-[12px] font-semibold text-white"><Play size={14} /> Resume</button>
              ) : null}
            </AdRow>
          ))}
        </div>
      </motion.section>
      </LayoutGroup>
    </div>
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
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${STATUS_TONE[ad.status] ?? "bg-surface-2 text-ink-soft"}`}
            >
              {ad.status}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
      <p className="mt-1.5 text-[13px] text-ink-soft">{ad.body}</p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-faint">
        <span className="tnum">{rupees(ad.rateCents)}/click</span>
        <span className="tnum">{rupees(ad.spentCents)} / {rupees(ad.budgetCents)} spent</span>
        <span className="tnum">{ad.clicks} {ad.clicks === 1 ? "click" : "clicks"}</span>
      </div>
      {children && <div className="mt-3 flex gap-2">{children}</div>}
    </div>
  );
}
