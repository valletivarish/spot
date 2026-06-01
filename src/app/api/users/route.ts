import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/collections";
import { json } from "@/lib/api";
import { userDTO } from "@/lib/enrich";

// People search / discovery. ?q= searches name/username/neighborhood/interests.
// With no query, returns people in the viewer's city, ranked by shared interests.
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

  const docs = await cols.users.find(filter).limit(48).toArray();

  // Light relevance: people who share more of your interests float up.
  const mine = new Set(viewer?.interests ?? []);
  docs.sort(
    (a, b) =>
      (b.interests?.filter((i) => mine.has(i)).length ?? 0) -
      (a.interests?.filter((i) => mine.has(i)).length ?? 0)
  );

  return json({ users: docs.map((u) => userDTO(u, viewer)) });
}
