import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { userDTO, activityDTO, groupDTO, vibeDTO, userMapFor } from "@/lib/enrich";
import { distanceKm } from "@/lib/utils";

// Heuristic Scout — real data, no LLM. ML can be flag-swapped in later (ai.recommendations).
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const intent = new URL(req.url).searchParams.get("intent") ?? "plan";
  const cols = await db();
  const interests = user.interests ?? [];

  if (intent === "people") {
    const people = await cols.users
      .find({ _id: { $ne: user._id }, interests: { $in: interests.length ? interests : [""] } })
      .limit(12).toArray();
    const scored = people
      .map((p) => ({ p, shared: (p.interests ?? []).filter((i) => interests.includes(i)).length }))
      .sort((a, b) => b.shared - a.shared)
      .slice(0, 8);
    return json({ intent, people: scored.map((s) => ({ ...userDTO(s.p), shared: s.shared })) });
  }

  if (intent === "vibes") {
    const vibes = await cols.vibes.find({ active: true }).limit(8).toArray();
    const um = await userMapFor(vibes.map((v) => v.hostId));
    return json({ intent, vibes: vibes.map((v) => vibeDTO(v, um)) });
  }

  if (intent === "groups") {
    const groups = await cols.groups
      .find({ category: { $in: interests.length ? interests : [""] }, "members.userId": { $ne: user._id } })
      .limit(8).toArray();
    return json({ intent, groups: groups.map((g) => groupDTO(g, new Map(), user._id!.toString())) });
  }

  // default: suggest a plan — soonest upcoming activity near the user matching interests
  const acts = await cols.activities
    .find({ status: "active", startAt: { $gte: new Date() } })
    .sort({ startAt: 1 }).limit(60).toArray();
  const um = await userMapFor([...acts.flatMap((a) => a.rsvps?.map((r) => r.userId) ?? []), ...acts.map((a) => a.organizerId)]);
  const ranked = acts
    .map((a) => {
      const dto = activityDTO(a, um, user);
      const interestBoost = interests.includes(a.category) ? -1 : 0; // prefer matches
      const dist = user.location && a.location ? distanceKm(user.location.coordinates, a.location.coordinates) : 99;
      return { dto, score: dist + interestBoost * 2 };
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, 5);
  return json({ intent: "plan", activities: ranked.map((r) => r.dto) });
}
