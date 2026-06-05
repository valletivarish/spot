import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/collections";
import { flagsFor, json } from "@/lib/api";

// Resolves the signed-in user's owned businesses for portal routing and the diner
// "switch to business" affordance. `primary` is the most recently created one.
export async function GET() {
  const user = await getCurrentUser();
  const flags = await flagsFor(user);
  if (!user || !flags["biz.profiles"]) return json({ enabled: false, businesses: [], primary: null });

  const cols = await db();
  const docs = await cols.businesses.find({ ownerId: user._id! }).sort({ createdAt: -1 }).toArray();
  const businesses = docs.map((b) => ({
    id: b._id!.toString(), name: b.name, bizType: b.bizType ?? b.category, status: b.status,
    neighborhood: b.neighborhood,
  }));
  return json({ enabled: true, businesses, primary: businesses[0] ?? null });
}
