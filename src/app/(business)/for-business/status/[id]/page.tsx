"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { ArrowLeft, Clock, CircleCheck, TriangleAlert, Ban, Loader2, ChevronRight } from "lucide-react";
import { fetcher, apiSend } from "@/lib/client";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

type Biz = { id: string; name: string; status: string; isOwner: boolean; rejectionReason?: string; neighborhood: string };
type Data = { business: Biz };

export default function BusinessStatusPage() {
  const { id } = useParams<{ id: string }>();
  const { data, mutate } = useSWR<Data>(`/api/businesses/${id}`, fetcher);
  const [busy, setBusy] = useState(false);
  const b = data?.business;

  async function resubmit() {
    setBusy(true);
    try { await apiSend(`/api/businesses/${id}`, "PATCH", { action: "resubmit" }); await mutate(); }
    finally { setBusy(false); }
  }

  return (
    <div className="pb-12">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <Link href="/for-business" className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-ink"><ArrowLeft size={18} /></Link>
        <h1 className="font-display text-lg font-extrabold text-ink">Business status</h1>
      </header>

      {!b ? (
        <div className="p-4"><Skeleton className="h-48 w-full" /></div>
      ) : !b.isOwner ? (
        <div className="p-6 text-center text-sm text-ink-soft">You can only view your own businesses here.</div>
      ) : (
        <div className="px-4 pt-6">
          <div className="rounded-3xl border border-line bg-surface p-6 text-center">
            {b.status === "pending" && <><Badge tone="amber"><Clock size={30} /></Badge>
              <H>Under review</H>
              <P>We are checking <b className="text-ink">{b.name}</b>. This usually takes a short while. We will let you know the moment you are live, then you can start running campaigns.</P></>}

            {b.status === "approved" && <><Badge tone="green"><CircleCheck size={30} /></Badge>
              <H>You are live!</H>
              <P><b className="text-ink">{b.name}</b> is approved and visible to nearby diners. Open your cockpit to launch your first campaign.</P>
              <Link href={`/business/${id}/marketing`} className="mt-4 block"><Button block size="lg">Open marketing cockpit <ChevronRight size={18} /></Button></Link></>}

            {b.status === "rejected" && <><Badge tone="coral"><TriangleAlert size={30} /></Badge>
              <H>A few changes needed</H>
              {b.rejectionReason && <p className="mt-3 rounded-xl bg-coral-soft/60 px-3 py-2 text-sm font-semibold text-coral-ink">{b.rejectionReason}</p>}
              <P>Update your details and resubmit, and we will take another look.</P>
              <div className="mt-4 space-y-2">
                <Button block size="lg" disabled={busy} onClick={resubmit}>{busy ? <Loader2 className="animate-spin" size={18} /> : "Resubmit for review"}</Button>
                <Link href="/for-business/register" className="block text-sm font-bold text-coral-ink">Register a different business</Link>
              </div></>}

            {b.status === "suspended" && <><Badge tone="ink"><Ban size={30} /></Badge>
              <H>Temporarily paused</H>
              <P><b className="text-ink">{b.name}</b> is currently paused. Please contact the Spot team to restore it.</P></>}
          </div>

          <Link href="/for-business" className="mt-4 block text-center text-sm font-bold text-ink-soft">Back to Spot for Business</Link>
        </div>
      )}
    </div>
  );
}

const TONE: Record<string, string> = {
  amber: "bg-amber-soft text-[#9a5a16]", green: "bg-green-soft text-green-ink",
  coral: "bg-coral-soft text-coral-ink", ink: "bg-surface-2 text-ink-soft",
};
function Badge({ tone, children }: { tone: string; children: React.ReactNode }) {
  return <span className={`mx-auto grid size-16 place-items-center rounded-2xl ${TONE[tone]}`}>{children}</span>;
}
function H({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-4 font-display text-xl font-extrabold text-ink">{children}</h2>;
}
function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-2 text-sm leading-relaxed text-ink-soft">{children}</p>;
}
