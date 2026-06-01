import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { flagsFor, json, fail } from "@/lib/api";
import { ObjectId } from "mongodb";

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


const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const flags = await flagsFor(user);
  if (!flags["biz.profiles"]) return fail("Not available", 404);
  const b = await req.json().catch(() => ({}));
  if (!b.name || !b.category) return fail("Name and category are required");
  const cols = await db();
  const doc = {
    _id: new ObjectId(),
    name: String(b.name).trim(),
    category: String(b.category),
    neighborhood: b.neighborhood || user.neighborhood || "",
    city: user.city || "",
    ownerId: user._id!,
    verified: true,
    photoSeed: slugify(String(b.name)),
    subscriptionTier: "free" as const,
    createdAt: new Date(),
  };
  await cols.businesses.insertOne(doc);
  return json({ id: doc._id.toString() }, { status: 201 });
}
