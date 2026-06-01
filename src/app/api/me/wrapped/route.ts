import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { metSetFor } from "@/lib/enrich";
import { DEFAULT_CATEGORIES } from "@/lib/config";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);

  const cols = await db();

  // Compute core stats
  const attended = user.attended ?? 0;
  const hosted = user.organized ?? 0;
  const streak = user.streak ?? 0;

  // Compute people met
  const peopleMet = (await metSetFor(user)).size;

  // Compute groups count
  const groups = await cols.groups.countDocuments({ "members.userId": user._id });

  // Compute top category from activities user RSVPed to
  let topCategory = user.interests?.[0] ?? "running"; // fallback
  let topVenue = "Your favorite spot"; // fallback

  const myActivities = await cols.activities
    .find({ "rsvps.userId": user._id })
    .project({ category: 1, venueName: 1, rsvps: 1 })
    .toArray();

  if (myActivities.length > 0) {
    // Tally category frequency
    const categoryCounts: Record<string, number> = {};
    const venueCounts: Record<string, number> = {};

    for (const activity of myActivities) {
      // Only count activities where user has status "in"
      const userRsvp = (activity.rsvps ?? []).find(
        (r: any) => r.userId.toString() === user._id!.toString() && r.status === "in"
      );

      if (userRsvp) {
        const cat = activity.category || "running";
        categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1;

        const venue = activity.venueName || "Unknown venue";
        venueCounts[venue] = (venueCounts[venue] ?? 0) + 1;
      }
    }

    // Find most frequent category
    if (Object.keys(categoryCounts).length > 0) {
      topCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0][0];
    }

    // Find most frequent venue
    if (Object.keys(venueCounts).length > 0) {
      topVenue = Object.entries(venueCounts).sort((a, b) => b[1] - a[1])[0][0];
    }
  }

  // Validate topCategory exists in DEFAULT_CATEGORIES, fallback if not
  if (!DEFAULT_CATEGORIES.find((c) => c.id === topCategory)) {
    topCategory = user.interests?.[0] ?? "running";
  }

  return json({
    name: user.name,
    attended,
    hosted,
    streak,
    peopleMet,
    groups,
    topCategory,
    topVenue,
  });
}
