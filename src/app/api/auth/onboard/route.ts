import { db } from "@/lib/collections";
import { setSession } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { userDTO } from "@/lib/enrich";
import { pointFor, neighborhoodByName } from "@/lib/geo";
import type { User } from "@/lib/types";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 14) || "spotter";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { phone, name, neighborhood, city, gender, interests, skills, lng, lat } = body as {
    phone?: string; name?: string; neighborhood?: string; city?: string; gender?: string;
    interests?: string[]; skills?: { category: string; level: string }[];
    lng?: number; lat?: number;
  };

  if (!phone || !name) return fail("Name and phone are required");
  const cols = await db();
  if (await cols.users.findOne({ phone })) return fail("That number is already registered", 409);

  // unique username
  let username = slug(name) + Math.floor(10 + Math.random() * 89);
  while (await cols.users.findOne({ username })) username = slug(name) + Math.floor(100 + Math.random() * 899);

  const nb = neighborhoodByName(neighborhood);
  const filled = [name, neighborhood, (interests?.length ?? 0) > 0, (skills?.length ?? 0) > 0];
  const profileComplete = 40 + Math.round((filled.filter(Boolean).length / filled.length) * 60);

  const user: User = {
    phone,
    name,
    username,
    gender: (gender as User["gender"]) ?? "unspecified",
    avatarSeed: slug(name) + username.slice(-2),
    neighborhood: neighborhood || nb?.name,
    city: city || nb?.city,
    // Precise GPS when granted; else a known-neighborhood centroid; else none.
    location:
      typeof lng === "number" && typeof lat === "number"
        ? { type: "Point", coordinates: [lng, lat] }
        : nb
        ? pointFor(neighborhood)
        : undefined,
    interests: interests ?? [],
    skills: skills ?? [],
    availability: [],
    verification: "phone",
    attended: 0,
    organized: 0,
    noShows: 0,
    hostRating: 0,
    ratingCount: 0,
    badges: ["founding-member"],
    streak: 0,
    cohorts: ["early-access"],
    roles: [],
    createdAt: new Date(),
    profileComplete,
  };
  const res = await cols.users.insertOne(user);
  await setSession(res.insertedId.toString());
  return json({ user: userDTO({ ...user, _id: res.insertedId }) });
}
