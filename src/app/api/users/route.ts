import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/collections";
import { json } from "@/lib/api";
import { userDTO } from "@/lib/enrich";
import { distanceKm } from "@/lib/utils";

// People search / discovery. ?q= searches name/username/neighborhood/interests.
// With no query, returns nearby people ranked by shared interests then proximity,
// and tells you WHY you match (shared interests + distance) so meeting feels less cold.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const viewer = await getCurrentUser();
  const cols = await db();

  const filter: Record<string, unknown> = {};
  if (viewer) filter._id = { $ne: viewer._id };

  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { username: rx }, { neighborhood: rx }, { interests: rx }];
  } else if (viewer?.city) {
    filter.city = viewer.city; // default surface: people in your city
  }

  const docs = await cols.users.find(filter).limit(60).toArray();

  const mine = new Set(viewer?.interests ?? []);
  const vloc = viewer?.location?.coordinates as [number, number] | undefined;

  const users = docs
    .map((u) => {
      const shared = (u.interests ?? []).filter((i) => mine.has(i));
      const dist = vloc && u.location ? distanceKm(vloc, u.location.coordinates as [number, number]) : undefined;
      return { ...userDTO(u, viewer), sharedInterests: shared, distanceKm: dist };
    })
    // shared interests first (the strongest "you'd click" signal), then nearest
    .sort((a, b) => b.sharedInterests.length - a.sharedInterests.length || (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));

  return json({ users });
}
