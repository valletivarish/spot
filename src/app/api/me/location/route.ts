import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";

// Live location follows the user (Zomato-style). Updates their stored
// location/city so server-side "nearby" feeds track where they actually are.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const { lng, lat, area, city } = await req.json().catch(() => ({}));

  const set: Record<string, unknown> = {};
  if (typeof lng === "number" && typeof lat === "number" && (lng || lat)) {
    set.location = { type: "Point", coordinates: [lng, lat] };
  }
  if (area) set.neighborhood = area;
  if (city) set.city = city;
  if (Object.keys(set).length === 0) return json({ ok: true });

  const cols = await db();
  await cols.users.updateOne({ _id: user._id }, { $set: set });
  return json({ ok: true });
}
