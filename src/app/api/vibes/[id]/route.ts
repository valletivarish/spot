import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { json, fail } from "@/lib/api";
import { vibeDTO, userMapFor } from "@/lib/enrich";
import type { UserDTO } from "@/lib/dto";

export async function GET(_req: Request, ctx: RouteContext<"/api/vibes/[id]">) {
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const cols = await db();
  const vibeId = new ObjectId(id);
  const vibe = await cols.vibes.findOne({ _id: vibeId });
  if (!vibe) return fail("Not found", 404);

  // Build user map: host + first 30 participants
  const userIds = [vibe.hostId, ...(vibe.participants?.slice(0, 30) ?? [])];
  const um = await userMapFor(userIds);

  // Get recent messages (last 80)
  const messages = await cols.vibeMessages
    .find({ vibeId })
    .sort({ createdAt: 1 })
    .limit(80)
    .toArray();

  // Build author map for messages
  const authorIds = messages.map((m) => m.authorId);
  const authorMap = await userMapFor(authorIds);

  // Build participants list (first 30)
  const participantUsers = (vibe.participants?.slice(0, 30) ?? [])
    .map((pid) => um.get(pid.toString()))
    .filter(Boolean);

  return json({
    vibe: vibeDTO(vibe, um),
    participants: participantUsers.map((u) => {
      const { _id, phone, ...rest } = u as any;
      return { ...(rest as UserDTO), id: u!._id!.toString() };
    }),
    messages: messages.map((m) => ({
      id: m._id!.toString(),
      vibeId: m.vibeId.toString(),
      authorId: m.authorId.toString(),
      author: (() => {
        const author = authorMap.get(m.authorId.toString());
        if (!author) return undefined;
        const { _id, phone, ...rest } = author as any;
        return { ...(rest as UserDTO), id: author._id!.toString() };
      })(),
      text: m.text,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}
