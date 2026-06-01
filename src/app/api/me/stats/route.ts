import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";

// Powers the first-week activation engine.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const cols = await db();
  const uid = user._id!.toString();

  const mine = await cols.activities.find({ "rsvps.userId": user._id }).project({ rsvps: 1 }).toArray();
  let joined = 0, broughtFriend = false;
  for (const a of mine) {
    const r = (a.rsvps ?? []).find((x: { userId: { toString(): string }; status: string; plusOnes?: number }) => x.userId.toString() === uid && x.status === "in");
    if (r) { joined++; if ((r.plusOnes ?? 0) > 0) broughtFriend = true; }
  }
  const groups = await cols.groups.countDocuments({ "members.userId": user._id });

  return json({
    profileComplete: user.profileComplete ?? 0,
    joined,
    broughtFriend,
    groups,
    hosted: user.organized ?? 0,
    attended: user.attended ?? 0,
  });
}
