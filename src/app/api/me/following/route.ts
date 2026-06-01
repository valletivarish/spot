import { getCurrentUser } from "@/lib/session";
import { json } from "@/lib/api";

// The set of user ids the viewer follows — a single shared source of truth
// that every inline FollowButton reads (so follow state is accurate everywhere).
export async function GET() {
  const user = await getCurrentUser();
  return json({ following: (user?.following ?? []).map((id) => id.toString()) });
}
