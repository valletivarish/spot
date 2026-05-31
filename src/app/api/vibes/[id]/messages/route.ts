import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { requireUser, json, fail, isResponse } from "@/lib/api";
import { userMapFor } from "@/lib/enrich";
import type { VibeMessage } from "@/lib/types";
import type { UserDTO } from "@/lib/dto";

export async function GET(_req: Request, ctx: RouteContext<"/api/vibes/[id]/messages">) {
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const cols = await db();
  const vibeId = new ObjectId(id);

  // Check vibe exists
  const vibe = await cols.vibes.findOne({ _id: vibeId });
  if (!vibe) return fail("Not found", 404);

  // Get messages
  const messages = await cols.vibeMessages
    .find({ vibeId })
    .sort({ createdAt: 1 })
    .limit(80)
    .toArray();

  // Build author map
  const authorIds = messages.map((m) => m.authorId);
  const authorMap = await userMapFor(authorIds);

  return json({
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

export async function POST(req: Request, ctx: RouteContext<"/api/vibes/[id]/messages">) {
  const user = await requireUser();
  if (isResponse(user)) return user;

  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const body = await req.json().catch(() => ({}));
  const text = (body as { text?: string }).text?.trim();
  if (!text) return fail("Message cannot be empty");

  const cols = await db();
  const vibeId = new ObjectId(id);

  // Check vibe exists
  const vibe = await cols.vibes.findOne({ _id: vibeId });
  if (!vibe) return fail("Not found", 404);

  // Insert message
  const message: VibeMessage = {
    vibeId,
    authorId: user._id!,
    text,
    createdAt: new Date(),
  };
  const result = await cols.vibeMessages.insertOne(message);

  // Add user to participants if not already
  await cols.vibes.updateOne(
    { _id: vibeId },
    { $addToSet: { participants: user._id! } }
  );

  // Build response
  const um = await userMapFor([user._id!]);
  const author = um.get(user._id!.toString());

  return json(
    {
      id: result.insertedId.toString(),
      vibeId,
      authorId: user._id!.toString(),
      author: author ? {
        id: author._id!.toString(),
        name: author.name,
        username: author.username,
        bio: author.bio,
        avatarSeed: author.avatarSeed,
        neighborhood: author.neighborhood,
        city: author.city,
        interests: author.interests ?? [],
        skills: author.skills ?? [],
        verification: author.verification,
        attended: author.attended ?? 0,
        organized: author.organized ?? 0,
        hostRating: Math.round((author.hostRating ?? 0) * 10) / 10,
        ratingCount: author.ratingCount ?? 0,
        badges: author.badges ?? [],
        streak: author.streak ?? 0,
        roles: author.roles ?? [],
        profileComplete: author.profileComplete ?? 0,
      } : undefined,
      text,
      createdAt: new Date().toISOString(),
    },
    { status: 201 }
  );
}
