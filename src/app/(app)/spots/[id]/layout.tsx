import type { Metadata } from "next";
import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";

// Rich link preview (WhatsApp/Instagram) — title, venue, live spots-left.
// The dynamic og:image is auto-attached from ./opengraph-image.
export async function generateMetadata(props: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await props.params;
  if (!ObjectId.isValid(id)) return {};
  try {
    const cols = await db();
    const a = await cols.activities.findOne({ _id: new ObjectId(id) });
    if (!a) return {};
    const going = (a.rsvps ?? []).filter((r) => r.status === "in").reduce((n, r) => n + 1 + (r.plusOnes ?? 0), 0);
    const left = Math.max(0, a.capacity - going);
    const title = `${a.title} · Spot`;
    const description = `${a.venueName ?? a.neighborhood} · ${left > 0 ? `${left} spots left` : "Full"} · Join on Spot`;
    return { title, description, openGraph: { title, description, type: "website" } };
  } catch {
    return {};
  }
}

export default function SpotLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
