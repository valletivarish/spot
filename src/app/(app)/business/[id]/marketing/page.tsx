"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import useSWR from "swr";
import {
  ArrowLeft, ChevronRight, Footprints, IndianRupee, Star, Users, Wallet,
  Megaphone, MessageCircle, MapPin, CalendarDays, Image as ImageIcon, Sparkles, TrendingUp, Ticket,
  Clock, TriangleAlert, Ban,
} from "lucide-react";
import { fetcher } from "@/lib/client";
import { rs } from "@/lib/marketing";
import { Skeleton } from "@/components/ui/Skeleton";

type Card = { id: string; kind: string; title: string; hint: string; href: string };
type Data = {
  business: { id: string; name: string; foodType: string; neighborhood: string; status: string; rejectionReason?: string };
  kpis: { walkInsThisWeek: number; costPerWalkInCents: number; walletBalanceCents: number; newReviews: number; optInList: number };
  counts: { activeOffers: number; campaignsLive: number; contacts: number; broadcasts: number; influencerDeals: number; reviewsToReply: number };
  cards: Card[];
};

const CARD_ICON: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  reviews: Star, festival: CalendarDays, broadcast: MessageCircle, offer: Ticket, contacts: Users,
};

export default function MarketingCockpit() {
  const { id } = useParams<{ id: string }>();
  const { data } = useSWR<Data>(`/api/businesses/${id}/marketing`, fetcher);

  const modules = (d: Data) => [
    { key: "campaigns", label: "Campaigns", icon: Megaphone, href: `/business/${id}/marketing/campaigns`, sub: `${d.counts.campaignsLive} live`, tint: "bg-coral-soft text-coral-ink" },
    { key: "reviews", label: "Reviews", icon: Star, href: `/business/${id}/marketing/reviews`, sub: d.counts.reviewsToReply ? `${d.counts.reviewsToReply} to reply` : "Get more", tint: "bg-amber-soft text-[#9a5a16]" },
    { key: "whatsapp", label: "WhatsApp", icon: MessageCircle, href: `/business/${id}/marketing/broadcasts`, sub: `${d.counts.broadcasts} sent`, tint: "bg-green-soft text-green-ink" },
    { key: "contacts", label: "Customers", icon: Users, href: `/business/${id}/marketing/contacts`, sub: `${d.counts.contacts} contacts`, tint: "bg-dusk-soft text-dusk" },
    { key: "gbp", label: "Google", icon: MapPin, href: `/business/${id}/marketing/gbp`, sub: "Grow profile", tint: "bg-coral-soft text-coral-ink" },
    { key: "calendar", label: "Festivals", icon: CalendarDays, href: `/business/${id}/marketing/calendar`, sub: "Plan ahead", tint: "bg-amber-soft text-[#9a5a16]" },
    { key: "content", label: "Content", icon: ImageIcon, href: `/business/${id}/marketing/content`, sub: "Reels & posts", tint: "bg-green-soft text-green-ink" },
    { key: "influencers", label: "Influencers", icon: Sparkles, href: `/business/${id}/marketing/influencers`, sub: `${d.counts.influencerDeals} deals`, tint: "bg-dusk-soft text-dusk" },
    { key: "growth", label: "Growth", icon: TrendingUp, href: `/business/${id}/marketing/growth`, sub: "Wallet & ROI", tint: "bg-coral-soft text-coral-ink" },
  ];

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <Link href={`/business/${id}`} className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></Link>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">Marketing</p>
          <h1 className="line-clamp-1 font-display text-lg font-extrabold text-ink">{data?.business.name ?? "…"}</h1>
        </div>
      </header>

      {!data ? (
        <div className="space-y-3 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
      ) : (
        <div className="space-y-5 px-4 pt-4">
          {data.business.status !== "approved" && (
            <Link href={`/for-business/status/${id}`}
              className={`flex items-center gap-3 rounded-2xl border p-3.5 ${data.business.status === "rejected" ? "border-coral/30 bg-coral-soft/50" : data.business.status === "suspended" ? "border-line bg-surface-2" : "border-amber/30 bg-amber-soft"}`}>
              <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${data.business.status === "rejected" ? "bg-coral text-white" : data.business.status === "suspended" ? "bg-ink text-paper" : "bg-amber text-white"}`}>
                {data.business.status === "rejected" ? <TriangleAlert size={17} /> : data.business.status === "suspended" ? <Ban size={17} /> : <Clock size={17} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-ink">
                  {data.business.status === "rejected" ? "Changes needed before you go live" : data.business.status === "suspended" ? "Your business is paused" : "Your business is under review"}
                </p>
                <p className="text-xs text-ink-soft">
                  {data.business.status === "rejected" ? (data.business.rejectionReason ?? "Tap to update and resubmit.") : data.business.status === "suspended" ? "Contact the Spot team to restore it." : "Set things up now. Campaigns go live once you are approved."}
                </p>
              </div>
              <ChevronRight size={18} className="shrink-0 text-ink-faint" />
            </Link>
          )}

          {/* Hero KPIs */}
          <div className="grid grid-cols-2 gap-3">
            <Kpi icon={<Footprints size={18} />} value={data.kpis.walkInsThisWeek} label="Walk-ins this week" />
            <Kpi icon={<IndianRupee size={18} />} value={data.kpis.costPerWalkInCents ? Math.round(data.kpis.costPerWalkInCents / 100) : 0} prefix="₹" label="Cost per walk-in" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip icon={<Wallet size={13} />} text={`Wallet ${rs(data.kpis.walletBalanceCents)}`} href={`/business/${id}/marketing/growth`} />
            <Chip icon={<Star size={13} />} text={`${data.kpis.newReviews} new reviews`} href={`/business/${id}/marketing/reviews`} />
            <Chip icon={<Users size={13} />} text={`${data.kpis.optInList} regulars`} href={`/business/${id}/marketing/contacts`} />
          </div>

          {/* Action cards (Today) */}
          {data.cards.length > 0 && (
            <section>
              <h2 className="mb-2 font-display text-base font-bold text-ink">Do this today</h2>
              <div className="space-y-2">
                {data.cards.map((c) => {
                  const Icon = CARD_ICON[c.kind] ?? Megaphone;
                  return (
                    <Link key={c.id} href={c.href} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 transition-shadow hover:shadow-[var(--shadow-sm)]">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coral-soft text-coral-ink"><Icon size={18} /></span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-sm font-bold text-ink">{c.title}</p>
                        <p className="text-xs text-ink-soft">{c.hint}</p>
                      </div>
                      <ChevronRight size={18} className="shrink-0 text-ink-faint" />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Module grid */}
          <section>
            <h2 className="mb-2 font-display text-base font-bold text-ink">Your marketing tools</h2>
            <div className="grid grid-cols-3 gap-2.5">
              {modules(data).map((m) => {
                const Icon = m.icon;
                return (
                  <Link key={m.key} href={m.href} className="flex flex-col gap-1.5 rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow-sm)] transition-shadow hover:shadow-[var(--shadow-md)]">
                    <span className={`grid size-9 place-items-center rounded-xl ${m.tint}`}><Icon size={18} /></span>
                    <span className="font-display text-sm font-bold leading-none text-ink">{m.label}</span>
                    <span className="text-[11px] leading-tight text-ink-faint">{m.sub}</span>
                  </Link>
                );
              })}
            </div>
          </section>

          <p className="pt-1 text-center text-xs text-ink-faint">Diners never pay. You spend only when a customer walks in.</p>
        </div>
      )}
    </div>
  );
}

function Kpi({ icon, value, label, prefix = "" }: { icon: React.ReactNode; value: number; label: string; prefix?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <span className="grid size-9 place-items-center rounded-full bg-surface-2 text-ink-soft">{icon}</span>
      <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-ink">{prefix}{value.toLocaleString("en-IN")}</p>
      <p className="text-xs text-ink-soft">{label}</p>
    </div>
  );
}

function Chip({ icon, text, href }: { icon: React.ReactNode; text: string; href: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft">
      {icon} {text}
    </Link>
  );
}
