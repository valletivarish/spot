"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import useSWR from "swr";
import { useState } from "react";
import {
  ArrowLeft, BadgeCheck, MapPin, Loader2, Check, Plus, Wallet, Ticket, Megaphone, Eye, Footprints, IndianRupee, X,
} from "lucide-react";
import { fetcher, apiPost, apiSend } from "@/lib/client";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { CategoryCover } from "@/components/ui/CategoryCover";
import { Tag } from "@/components/ui/Tag";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);
const rs = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;

type Biz = { id: string; name: string; category: string; neighborhood: string; verified: boolean; claimed: boolean; canClaim: boolean; isOwner: boolean; walletBalanceCents?: number };
type OfferRow = { id: string; title: string; deal: string; status: string; claimedCount: number; redeemedCount: number; redemptionCap: number; perRedemption: number; validTo: string };
type Data = { business: Biz; relatedCount: number; offers: OfferRow[] };

export default function BusinessProfile() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, mutate } = useSWR<Data>(`/api/businesses/${id}`, fetcher);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null); // customer's claimed code

  const b = data?.business;

  async function claim() {
    setBusy(true);
    try { await apiPost(`/api/businesses/${id}`); await mutate(); } finally { setBusy(false); }
  }
  async function getOffer(offerId: string) {
    setBusy(true); setMsg(null);
    try {
      const r = await apiPost<{ code: string }>(`/api/offers/${offerId}/claim`);
      setCode(r.code); await mutate();
    } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  }

  if (!b) return <div className="p-4"><Skeleton className="h-40 w-full" /><Skeleton className="mt-3 h-6 w-1/2" /></div>;
  const c = catOf(b.category);
  const offers = data!.offers ?? [];

  return (
    <div className="pb-28">
      <div className="relative">
        <CategoryCover color={c?.color ?? "#FF5A3C"} id={b.category} className="h-40 w-full" rounded="rounded-none" />
        <button onClick={() => router.back()} className="absolute left-3 top-3 grid size-10 place-items-center rounded-full bg-paper text-ink"><ArrowLeft size={20} /></button>
      </div>

      <div className="px-4 pt-4">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl font-extrabold text-ink">{b.name}</h1>
          {b.verified && <BadgeCheck className="text-coral" />}
        </div>
        <p className="mt-1 text-ink-soft">{b.neighborhood} · {c?.label}</p>

        {/* ---------- CUSTOMER VIEW ---------- */}
        {!b.isOwner && (
          <div className="mt-5 space-y-3">
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="font-display font-bold text-ink">About</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{c?.label ?? "Local"} spot in {b.neighborhood}.</p>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft"><MapPin size={14} className="text-coral" /> {b.neighborhood}</p>
              <p className="mt-1 text-sm text-ink-soft">{data!.relatedCount} Spot {data!.relatedCount === 1 ? "plan happening" : "plans happening"} near here.</p>
            </div>

            {offers.length > 0 && (
              <div>
                <h2 className="mb-2 font-display text-base font-bold text-ink">Offers</h2>
                <div className="space-y-2">
                  {offers.map((o) => (
                    <div key={o.id} className="rounded-2xl border border-coral/30 bg-coral-soft/40 p-4">
                      <p className="flex items-center gap-1.5 font-display font-bold text-ink"><Ticket size={16} className="text-coral" /> {o.title}</p>
                      <p className="mt-0.5 text-sm text-ink-soft">{o.deal}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs text-ink-faint">{o.claimedCount} claimed{o.redemptionCap ? ` of ${o.redemptionCap}` : ""}</span>
                        <Button size="sm" disabled={busy} onClick={() => getOffer(o.id)}>{busy ? <Loader2 className="animate-spin" size={14} /> : "Get offer"}</Button>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-center text-xs text-ink-faint">Always free for you. Show your code at the counter.</p>
              </div>
            )}

            {b.canClaim ? (
              <button onClick={claim} disabled={busy} className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line-strong px-4 py-3 text-sm font-semibold text-ink-soft hover:border-coral">
                {busy ? <Loader2 className="animate-spin" size={16} /> : <>Own this business? <span className="text-coral">List it free &amp; promote</span></>}
              </button>
            ) : (
              <p className="text-center text-xs text-ink-faint">Verified business on Spot</p>
            )}
            {msg && <p className="text-center text-sm font-semibold text-coral-ink">{msg}</p>}
          </div>
        )}

        {/* ---------- OWNER CONSOLE ---------- */}
        {b.isOwner && (
          <Link href={`/business/${id}/marketing`} className="mt-5 flex items-center gap-3 rounded-2xl border border-coral/30 bg-coral-soft/50 p-4">
            <span className="grid size-10 place-items-center rounded-xl bg-coral text-white"><Megaphone size={18} /></span>
            <div className="flex-1">
              <p className="font-display font-bold text-ink">Open your marketing cockpit</p>
              <p className="text-xs text-ink-soft">Campaigns, WhatsApp, reviews, Google, festivals, growth.</p>
            </div>
            <ArrowLeft size={18} className="rotate-180 text-ink-faint" />
          </Link>
        )}
        {b.isOwner && <OwnerConsole id={id} biz={b} offers={offers} onChange={() => mutate()} />}
      </div>

      {/* claimed-code modal */}
      {code && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-6" role="dialog">
          <button aria-label="Close" className="absolute inset-0 bg-black/60" onClick={() => setCode(null)} />
          <div className="relative z-10 w-full max-w-[320px] rounded-3xl border border-line bg-paper p-6 text-center">
            <p className="text-sm font-semibold text-ink-soft">Show this at the counter</p>
            <p className="my-3 font-mono text-4xl font-extrabold tracking-[0.3em] text-coral">{code}</p>
            <p className="text-xs text-ink-faint">One-time code. Staff confirms it to apply your offer. You pay nothing to Spot.</p>
            <Button block className="mt-4" onClick={() => setCode(null)}>Done</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function OwnerConsole({ id, biz, offers, onChange }: { id: string; biz: Biz; offers: OfferRow[]; onChange: () => void }) {
  const wallet = biz.walletBalanceCents ?? 0;
  const claims = offers.reduce((n, o) => n + o.claimedCount, 0);
  const walkIns = offers.reduce((n, o) => n + o.redeemedCount, 0);
  const cpv = walkIns ? offers.reduce((n, o) => n + o.redeemedCount * o.perRedemption, 0) / walkIns : 0;

  const [topping, setTopping] = useState(false);
  const [redeem, setRedeem] = useState("");
  const [redeemBusy, setRedeemBusy] = useState(false);
  const [redeemMsg, setRedeemMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  async function topUp(amountRupees: number) {
    setTopping(true);
    await new Promise((r) => setTimeout(r, 800)); // simulated gateway
    try { await apiPost(`/api/businesses/${id}/wallet`, { amountCents: amountRupees * 100 }); onChange(); } finally { setTopping(false); }
  }
  async function doRedeem() {
    const code = redeem.trim().toUpperCase();
    if (!code || redeemBusy) return;
    setRedeemBusy(true); setRedeemMsg(null);
    try {
      const r = await apiPost<{ offerTitle: string; charged: number }>(`/api/businesses/${id}/redeem`, { code });
      setRedeemMsg({ ok: true, text: `Redeemed "${r.offerTitle}". Charged ₹${r.charged}.` });
      setRedeem(""); onChange();
    } catch (e) { setRedeemMsg({ ok: false, text: (e as Error).message }); } finally { setRedeemBusy(false); }
  }

  return (
    <div className="mt-5 space-y-4">
      {/* Wallet */}
      <div className="rounded-2xl border border-coral/30 bg-coral-soft/50 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-coral-ink"><Wallet size={13} /> Ad wallet</p>
            <p className="mt-0.5 font-display text-2xl font-extrabold text-ink">{rs(wallet)}</p>
          </div>
          <Button size="sm" disabled={topping} onClick={() => topUp(500)}>{topping ? <Loader2 className="animate-spin" size={14} /> : "+ Add ₹500"}</Button>
        </div>
        <div className="mt-2 flex gap-2">
          {[1000, 2000].map((a) => (
            <button key={a} disabled={topping} onClick={() => topUp(a)} className="flex-1 rounded-xl border border-line-strong py-1.5 text-xs font-bold text-ink-soft hover:border-coral disabled:opacity-50">+ {`₹${a.toLocaleString("en-IN")}`}</button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-ink-faint">You only spend when a customer actually walks in and staff confirm their code. Payments are simulated in this build.</p>
      </div>

      {/* Live dashboard */}
      <div className="grid grid-cols-3 gap-2">
        <Stat icon={<Eye size={16} />} value={claims} label="Claims" />
        <Stat icon={<Footprints size={16} />} value={walkIns} label="Walk-ins" />
        <Stat icon={<IndianRupee size={16} />} value={cpv ? Math.round(cpv) : 0} label="Cost / visit" prefix="₹" />
      </div>

      {/* Redeem a code (staff) */}
      <div className="rounded-2xl border border-line bg-surface p-4">
        <p className="font-display font-bold text-ink">Redeem a code</p>
        <p className="mt-0.5 text-xs text-ink-soft">A customer is at your counter? Type their code to confirm the visit.</p>
        <div className="mt-2 flex gap-2">
          <input value={redeem} onChange={(e) => setRedeem(e.target.value.toUpperCase())} placeholder="6-digit code"
            className="flex-1 rounded-xl border border-line-strong bg-surface px-3 py-2.5 font-mono text-lg tracking-widest text-ink outline-none focus:border-coral" />
          <Button disabled={!redeem.trim() || redeemBusy} onClick={doRedeem}>{redeemBusy ? <Loader2 className="animate-spin" size={16} /> : "Confirm"}</Button>
        </div>
        {redeemMsg && <p className={cn("mt-2 text-sm font-semibold", redeemMsg.ok ? "text-green-ink" : "text-coral-ink")}>{redeemMsg.text}</p>}
      </div>

      {/* Offers */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-ink">Your offers</h2>
          <Button size="sm" variant="secondary" onClick={() => setCreateOpen(true)}><Plus size={15} /> New offer</Button>
        </div>
        {offers.length ? (
          <div className="space-y-2">
            {offers.map((o) => (
              <div key={o.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 font-display font-bold text-ink"><Megaphone size={15} className="text-coral" /> {o.title}</p>
                  <Tag tone={o.status === "active" ? "green" : "default"}>{o.status}</Tag>
                </div>
                <p className="mt-0.5 text-sm text-ink-soft">{o.deal}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                  <span><b className="text-ink">{o.claimedCount}</b> claimed</span>
                  <span><b className="text-ink">{o.redeemedCount}</b> walk-ins</span>
                  <span>cap {o.redemptionCap}</span>
                  <span>{`₹${o.perRedemption}`}/visit</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line-strong p-5 text-center">
            <p className="text-sm font-semibold text-ink">No offers yet</p>
            <p className="mt-0.5 text-xs text-ink-soft">Post a deal that reaches nearby people. You pay only per walk-in.</p>
            <Button size="sm" className="mt-3" onClick={() => setCreateOpen(true)}><Plus size={15} /> Create your first offer</Button>
          </div>
        )}
      </div>

      {createOpen && <CreateOfferSheet businessId={biz.id} category={biz.category} onClose={() => setCreateOpen(false)} onCreated={() => { setCreateOpen(false); onChange(); }} />}
    </div>
  );
}

const OFFER_TEMPLATES = [
  "First session free",
  "20% off this week",
  "Free trial class",
  "Buy 1 get 1",
  "Flat ₹100 off",
];

function CreateOfferSheet({ businessId, category, onClose, onCreated }: { businessId: string; category: string; onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [deal, setDeal] = useState("");
  const [perRedemption, setPerRedemption] = useState(category === "cafe" ? 15 : 30);
  const [cap, setCap] = useState(100);
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    if (!title.trim() || !deal.trim()) { setErr("Add an offer title and the deal"); return; }
    setBusy(true); setErr(null);
    try {
      await apiPost("/api/offers", { businessId, title, deal, perRedemptionRupees: perRedemption, redemptionCap: cap, validDays: days });
      onCreated();
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center" role="dialog">
      <button aria-label="Close" className="absolute inset-0 bg-black/55" onClick={onClose} />
      <div className="relative z-10 max-h-[88vh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl border-t border-line bg-paper p-5 pb-8 safe-bottom">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold text-ink">New offer</h2>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-full bg-surface-2 text-ink-soft"><X size={16} /></button>
        </div>

        <label className="text-sm font-bold text-ink">Offer</label>
        <div className="no-scrollbar mt-1.5 mb-2 flex gap-2 overflow-x-auto">
          {OFFER_TEMPLATES.map((t) => (
            <button key={t} onClick={() => setTitle(t)} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold", title === t ? "border-coral bg-coral-soft text-coral-ink" : "border-line-strong text-ink-soft")}>{t}</button>
          ))}
        </div>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. First session free"
          className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 font-semibold text-ink outline-none focus:border-coral" />

        <label className="mt-3 block text-sm font-bold text-ink">Details</label>
        <textarea value={deal} onChange={(e) => setDeal(e.target.value)} rows={2} placeholder="e.g. Free first gym session + ₹300 off your first month, valid this week."
          className="mt-1.5 w-full resize-none rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral" />

        <div className="mt-3 grid grid-cols-2 gap-3">
          <Stepper label="Pay per walk-in" value={perRedemption} onDec={() => setPerRedemption((v) => Math.max(5, v - 5))} onInc={() => setPerRedemption((v) => v + 5)} prefix="₹" />
          <Stepper label="Redemption cap" value={cap} onDec={() => setCap((v) => Math.max(10, v - 10))} onInc={() => setCap((v) => v + 10)} />
        </div>
        <div className="mt-3">
          <Stepper label="Runs for (days)" value={days} onDec={() => setDays((v) => Math.max(1, v - 1))} onInc={() => setDays((v) => v + 1)} />
        </div>

        <p className="mt-3 rounded-xl bg-surface-2 p-3 text-xs text-ink-soft">You&apos;re charged {`₹${perRedemption}`} only when a customer walks in and you confirm their code. Max spend this run: {`₹${(perRedemption * cap).toLocaleString("en-IN")}`}.</p>

        {err && <p className="mt-2 text-sm font-semibold text-coral-ink">{err}</p>}
        <Button block size="lg" className="mt-3" disabled={busy || !title.trim() || !deal.trim()} onClick={submit}>
          {busy ? <Loader2 className="animate-spin" size={20} /> : "Go live"}
        </Button>
      </div>
    </div>
  );
}

function Stepper({ label, value, onDec, onInc, prefix = "" }: { label: string; value: number; onDec: () => void; onInc: () => void; prefix?: string }) {
  return (
    <div>
      <label className="text-xs font-bold text-ink-soft">{label}</label>
      <div className="mt-1 flex items-center justify-between rounded-2xl border border-line-strong px-3 py-2">
        <button onClick={onDec} className="grid size-7 place-items-center rounded-full text-ink-soft">-</button>
        <span className="font-display text-lg font-extrabold tabular-nums text-ink">{prefix}{value}</span>
        <button onClick={onInc} className="grid size-7 place-items-center rounded-full text-coral">+</button>
      </div>
    </div>
  );
}

function Stat({ icon, value, label, prefix = "" }: { icon: React.ReactNode; value: number; label: string; prefix?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-3 text-center">
      <span className="mx-auto mb-1 grid size-8 place-items-center rounded-full bg-surface-2 text-ink-soft">{icon}</span>
      <p className="font-display text-lg font-extrabold tabular-nums text-ink">{prefix}{value.toLocaleString("en-IN")}</p>
      <p className="text-[11px] leading-tight text-ink-faint">{label}</p>
    </div>
  );
}
