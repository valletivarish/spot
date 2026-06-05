import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { flagsFor, json, fail } from "@/lib/api";
import { bizCategory } from "@/lib/marketing";
import { ObjectId } from "mongodb";

export async function GET(req: Request) {
  // Gate at the data layer too: if the marketing layer is flagged off, stay dark.
  const user = await getCurrentUser();
  const flags = await flagsFor(user);
  if (!flags["biz.profiles"]) return json({ businesses: [], enabled: false });

  const q = new URL(req.url).searchParams;
  const cols = await db();
  // Diner discovery only ever shows approved businesses.
  const filter: Record<string, unknown> = { status: "approved" };
  if (q.get("category")) filter.bizType = q.get("category");
  if (q.get("nb")) filter.neighborhood = q.get("nb");
  const docs = await cols.businesses.find(filter).limit(50).toArray();
  return json({
    enabled: true,
    businesses: docs.map((b) => ({
      id: b._id!.toString(), name: b.name, category: b.category, bizType: b.bizType,
      neighborhood: b.neighborhood, city: b.city, verified: b.verified, photoSeed: b.photoSeed,
      subscriptionTier: b.subscriptionTier,
      promoted: b.subscriptionTier === "pro" || b.subscriptionTier === "premium",
      claimed: !!b.ownerId,
    })),
  });
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Registration. A diner becomes a business owner here. The business is created in
// "pending" state — invisible to diners, unable to spend or go live — until a founder
// approves it in the console. This is the controlled, billable set of businesses.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const flags = await flagsFor(user);
  if (!flags["biz.profiles"]) return fail("Not available", 404);

  const b = await req.json().catch(() => ({}));
  const name = String(b.name ?? "").trim();
  const cat = bizCategory(b.bizType);
  if (!name) return fail("Add your business name");
  if (!cat) return fail("Pick your business type");
  if (!String(b.contactName ?? "").trim()) return fail("Add a contact name");
  if (!String(b.contactPhone ?? "").trim()) return fail("Add a contact phone");

  const cols = await db();
  const now = new Date();
  const lng = Number(b.lng);
  const lat = Number(b.lat);
  const hasGeo = Number.isFinite(lng) && Number.isFinite(lat);

  const doc = {
    _id: new ObjectId(),
    name,
    category: cat.id, // legacy field mirrors bizType
    bizType: cat.id,
    neighborhood: String(b.neighborhood || user.neighborhood || "").trim(),
    city: String(b.city || user.city || "").trim(),
    ownerId: user._id!,
    verified: false,
    photoSeed: slugify(name) || "spot",
    subscriptionTier: "free" as const,
    walletBalanceCents: 0,
    status: "pending" as const,
    contactName: String(b.contactName).trim(),
    contactPhone: String(b.contactPhone).trim(),
    address: String(b.address ?? "").trim() || undefined,
    gstin: String(b.gstin ?? "").trim().toUpperCase() || undefined,
    location: hasGeo ? { type: "Point" as const, coordinates: [lng, lat] as [number, number] } : undefined,
    appliedAt: now,
    createdAt: now,
  };
  await cols.businesses.insertOne(doc);
  // Grant the business role (idempotent) so the app routes them to the portal.
  await cols.users.updateOne({ _id: user._id! }, { $addToSet: { roles: "business" } });

  return json({ id: doc._id.toString(), status: doc.status }, { status: 201 });
}
