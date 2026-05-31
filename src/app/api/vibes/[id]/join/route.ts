import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { requireUser, json, fail, isResponse } from "@/lib/api";

export async function POST(req: Request, ctx: RouteContext<"/api/vibes/[id]/join">) {
  const user = await requireUser();
  if (isResponse(user)) return user;

  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const cols = await db();
  const vibeId = new ObjectId(id);
  const vibe = await cols.vibes.findOne({ _id: vibeId });
  if (!vibe) return fail("Not found", 404);

  const isParticipant = vibe.participants?.some((p) => p.toString() === user._id!.toString());

  if (isParticipant) {
    // Remove from participants
    await cols.vibes.updateOne(
      { _id: vibeId },
      { $pull: { participants: user._id! } }
    );
  } else {
    // Add to participants
    await cols.vibes.updateOne(
      { _id: vibeId },
      { $addToSet: { participants: user._id! } }
    );
  }

  // Get updated participant count
  const updated = await cols.vibes.findOne({ _id: vibeId });
  const participantCount = updated?.participants?.length ?? 0;

  return json({
    joined: !isParticipant,
    participantCount,
  });
}
