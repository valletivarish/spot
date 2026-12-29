import { OPEN_TO_ALL } from "@/lib/audience";
import type { Metadata } from "next";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { getDb } from "@/lib/db";
import { coverFor, ogCoverFor } from "@/lib/covers";
import { SESSION_COOKIE, readSession } from "@/lib/sessionToken";
import { JoinCta } from "./JoinCta";

// The page a shared plan link opens. Anyone can see it, signed in or not; people already
// on Spot go straight to the real plan. It shows only what an invite would say: no names
// or faces of who's going, just how many.

type Params = { params: Promise<{ id: string }> };

const load = cache(async (id: string) => {
  if (!ObjectId.isValid(id)) return null;
  const d = await getDb();
  const a = await d.collection("activities").findOne(
    { _id: new ObjectId(id), ...OPEN_TO_ALL },
    { projection: { title: 1, startAt: 1, durationMins: 1, venueName: 1, neighborhood: 1, city: 1, category: 1, coverSeed: 1, rsvps: 1, capacity: 1, womenOnly: 1, organizerId: 1, description: 1 } },
  );
  if (!a) return null;
  const host = a.organizerId && ObjectId.isValid(String(a.organizerId)) ? await d.collection("users").findOne({ _id: new ObjectId(String(a.organizerId)) }, { projection: { name: 1, privacy: 1 } }) : null;
  if (host?.privacy === "private") return null;
  const start = new Date(a.startAt as string | Date);
  const durationMins = Number(a.durationMins) || 90;
  // "Kondapur, Kondapur": the venue often is the neighbourhood
  const where = [...new Set([a.venueName, a.neighborhood].map((x) => String(x ?? "").trim()).filter((x) => x && x !== "Nearby"))].join(", ");
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { ...o, timeZone: "Asia/Kolkata" }).format(start);
  return {
    id,
    title: String(a.title),
    when: `${fmt({ weekday: "short", day: "numeric", month: "short" })}, ${fmt({ hour: "numeric", minute: "2-digit", hour12: true })}`,
    where,
    venue: String(a.venueName ?? ""),
    startISO: start.toISOString(),
    endISO: new Date(start.getTime() + durationMins * 60000).toISOString(),
    ogCover: ogCoverFor(a.category as string, (a.coverSeed as string) ?? id),
    going: ((a.rsvps as { status: string }[]) ?? []).filter((r) => r.status === "in").length,
    capacity: Number(a.capacity) || 0,
    womenOnly: Boolean(a.womenOnly),
    city: String(a.city ?? ""),
    host: host ? String(host.name ?? "").split(" ")[0] : "",
    description: String(a.description ?? ""),
    cover: coverFor(a.category as string, (a.coverSeed as string) ?? id, 1200),
    over: start.getTime() + durationMins * 60000 < Date.now(),
  };
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const p = await load(id);
  if (!p) return { title: "Plan not found", robots: { index: false } };
  const description = `${p.when}${p.where ? ` · ${p.where}` : ""} · ${p.going} going. Join on Spot.`;
  return {
    title: p.title,
    description,
    alternates: { canonical: `/p/${id}` },
    // the link is for the people it was sent to, not for search
    robots: { index: false, follow: false },
    openGraph: { title: p.title, description, url: `/p/${id}`, images: [{ url: p.ogCover, width: 1200, height: 630 }], type: "website" },
    twitter: { card: "summary_large_image", title: p.title, description, images: [p.ogCover] },
  };
}

export default async function SharedPlan({ params }: Params) {
  const { id } = await params;
  const signedIn = !!readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (signedIn) redirect(`/meet/plans/${id}`);
  const p = await load(id);
  if (!p) notFound();
  const ld = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: p.title,
    startDate: p.startISO,
    endDate: p.endISO,
    eventStatus: p.over ? "https://schema.org/EventCompleted" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    ...(p.description ? { description: p.description } : {}),
    image: [p.ogCover],
    location: { "@type": "Place", name: p.venue || p.where || p.city, address: { "@type": "PostalAddress", addressLocality: p.city, addressCountry: "IN", ...(p.where ? { streetAddress: p.where } : {}) } },
    ...(p.host ? { organizer: { "@type": "Person", name: p.host } } : {}),
  };
  const spots = p.capacity ? Math.max(0, p.capacity - p.going) : null;

  return (
    <main className="theme-day relative min-h-dvh bg-bg pb-36 text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <div className="relative h-[46vh] min-h-[300px] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.cover} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-bg via-bg/70 to-transparent" />
        <span className="absolute left-4 top-[max(1rem,env(safe-area-inset-top))] rounded-full bg-black/30 px-3 py-1.5 text-[13px] font-semibold text-white backdrop-blur-md">
          You&apos;re invited
        </span>
      </div>
      <div className="relative -mt-16 px-5">
        <h1 className="font-display text-[32px] font-semibold leading-[1.05] text-balance">{p.title}</h1>
        {p.host && <p className="mt-2 text-[14px] text-ink-soft">Hosted by {p.host}</p>}
        <div className="mt-5 space-y-3 rounded-3xl bg-surface p-4" style={{ boxShadow: "var(--shadow-card)" }}>
          <p className="flex items-center gap-3 text-[15px]">
            <CalendarDays size={18} className="text-mint-deep" /> {p.when}
          </p>
          {p.where && (
            <p className="flex items-center gap-3 text-[15px]">
              <MapPin size={18} className="text-mint-deep" /> {p.where}
            </p>
          )}
          <p className="flex items-center gap-3 text-[15px]">
            <Users size={18} className="text-mint-deep" /> {p.going} going{spots != null && ` · ${spots} ${spots === 1 ? "spot" : "spots"} left`}
          </p>
        </div>
        {p.womenOnly && <p className="mt-4 rounded-2xl bg-rose-soft px-4 py-3 text-[13.5px] font-semibold text-rose">Women only</p>}
        {p.description && <p className="mt-5 text-[15px] leading-relaxed text-ink-soft">{p.description}</p>}
      </div>
      <JoinCta id={p.id} over={p.over} city={p.city} />
    </main>
  );
}
