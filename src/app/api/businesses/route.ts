import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { flagsFor, json } from "@/lib/api";

export async function GET(req: Request) {
  // Gate at the data layer too: if the marketing layer is flagged off, stay dark.
  const user = await getCurrentUser();
  const flags = await flagsFor(user);
  if (!flags["biz.profiles"]) return json({ businesses: [], enabled: false });

  const q = new URL(req.url).searchParams;
  const cols = await db();
  const filter: Record<string, unknown> = {};
  if (q.get("category")) filter.category = q.get("category");
  if (q.get("nb")) filter.neighborhood = q.get("nb");
  const docs = await cols.businesses.find(filter).limit(50).toArray();
  return json({
    enabled: true,
    businesses: docs.map((b) => ({
      id: b._id!.toString(), name: b.name, category: b.category, neighborhood: b.neighborhood,
      city: b.city, verified: b.verified, photoSeed: b.photoSeed, subscriptionTier: b.subscriptionTier,
      promoted: b.subscriptionTier === "pro" || b.subscriptionTier === "premium",
      claimed: !!b.ownerId,
    })),
  });
}
