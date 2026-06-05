"use client";

import Link from "next/link";
import useSWR from "swr";
import { ArrowLeft, Store, Footprints, MessageCircle, Users, ChevronRight, Clock, CircleCheck, TriangleAlert, Plus } from "lucide-react";
import { fetcher } from "@/lib/client";
import { bizCategory } from "@/lib/marketing";
import { SpotPin } from "@/components/ui/SpotPin";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

type Biz = { id: string; name: string; bizType: string; status: string; neighborhood: string };
type Data = { enabled: boolean; businesses: Biz[]; primary: Biz | null };

const VALUE_PROPS = [
  { icon: Footprints, title: "Pay only per walk-in", hint: "No flat fees. You are charged a small amount only when a customer actually walks in with a code." },
  { icon: MessageCircle, title: "Every channel, one place", hint: "WhatsApp, Google, Instagram and the Spot feed - launch a campaign across all of them in two minutes." },
  { icon: Users, title: "Own your regulars", hint: "Build a customer list with table QRs and bring them back with festival and weekend offers." },
];

export default function ForBusiness() {
  const { data } = useSWR<Data>("/api/me/business", fetcher);
  const primary = data?.primary ?? null;

  return (
    <div className="pb-12">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper px-4 py-3">
        <span className="flex items-center gap-1.5"><SpotPin size={20} /><span className="font-display text-lg font-extrabold text-ink">Spot for Business</span></span>
        <Link href="/" className="flex items-center gap-1 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-bold text-ink-soft">
          <ArrowLeft size={13} /> Spot
        </Link>
      </header>

      <div className="space-y-6 px-4 pt-5">
        <div>
          <h1 className="font-display text-[26px] font-extrabold leading-tight text-ink">Turn nearby diners into walk-ins.</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">List your restaurant, café or pub, run local campaigns, and pay only when a customer actually walks in. Diners never pay.</p>
        </div>

        {/* Your businesses / status */}
        {!data ? (
          <Skeleton className="h-24 w-full" />
        ) : data.businesses.length > 0 ? (
          <section className="space-y-2">
            <h2 className="font-display text-sm font-bold text-ink-faint">Your business{data.businesses.length > 1 ? "es" : ""}</h2>
            {data.businesses.map((b) => <BizCard key={b.id} b={b} />)}
            <Link href="/for-business/register" className="flex items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line-strong px-4 py-3 text-sm font-bold text-ink-soft hover:border-coral hover:text-coral">
              <Plus size={16} /> Register another business
            </Link>
          </section>
        ) : (
          <Link href="/for-business/register" className="block">
            <Button block size="lg"><Store size={18} /> Register your business</Button>
          </Link>
        )}

        {/* Value props */}
        <section className="space-y-2.5">
          {VALUE_PROPS.map((v) => {
            const Icon = v.icon;
            return (
              <div key={v.title} className="flex gap-3 rounded-2xl border border-line bg-surface p-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coral-soft text-coral-ink"><Icon size={18} /></span>
                <div>
                  <p className="font-display text-sm font-bold text-ink">{v.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{v.hint}</p>
                </div>
              </div>
            );
          })}
        </section>

        <p className="text-center text-xs text-ink-faint">Every new business is reviewed by our team before it goes live.</p>
      </div>
    </div>
  );
}

function BizCard({ b }: { b: Biz }) {
  const cat = bizCategory(b.bizType);
  const live = b.status === "approved";
  const href = live ? `/business/${b.id}/marketing` : `/for-business/status/${b.id}`;

  const badge =
    b.status === "approved" ? { icon: CircleCheck, text: "Live", cls: "bg-green-soft text-green-ink" }
    : b.status === "pending" ? { icon: Clock, text: "Under review", cls: "bg-amber-soft text-[#9a5a16]" }
    : b.status === "rejected" ? { icon: TriangleAlert, text: "Needs changes", cls: "bg-coral-soft text-coral-ink" }
    : { icon: TriangleAlert, text: "Suspended", cls: "bg-surface-2 text-ink-soft" };
  const Badge = badge.icon;

  return (
    <Link href={href} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 transition-shadow hover:shadow-[var(--shadow-sm)]">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coral-soft text-coral-ink"><Store size={18} /></span>
      <div className="min-w-0 flex-1">
        <p className="font-display font-bold leading-tight text-ink">{b.name}</p>
        <p className="text-xs text-ink-soft">{cat?.label ?? b.bizType} · {b.neighborhood || "—"}</p>
      </div>
      <span className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${badge.cls}`}><Badge size={12} /> {badge.text}</span>
      <ChevronRight size={18} className="shrink-0 text-ink-faint" />
    </Link>
  );
}
