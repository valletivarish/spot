import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { userMapFor, userDTO } from "@/lib/enrich";
import { json, fail } from "@/lib/api";

function parse(key: string) {
  const i = key.indexOf("_");
  return { kind: key.slice(0, i), refId: key.slice(i + 1) };
}

export async function GET(_req: Request, ctx: RouteContext<"/api/chats/[key]">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const { key } = await ctx.params;
  const { kind, refId } = parse(key);
  if (!ObjectId.isValid(refId)) return fail("Not found", 404);

  const cols = await db();
  let title = "Chat";
  if (kind === "group") title = (await cols.groups.findOne({ _id: new ObjectId(refId) }))?.name ?? title;
  else if (kind === "activity") title = (await cols.activities.findOne({ _id: new ObjectId(refId) }))?.title ?? title;
  else if (kind === "dm") {
    const chat = await cols.chats.findOne({ _id: new ObjectId(refId) });
    if (!chat || !chat.memberIds.some((id) => id.toString() === user._id!.toString())) return fail("Not found", 404);
    const otherId = chat.memberIds.find((id) => id.toString() !== user._id!.toString());
    title = (otherId ? await cols.users.findOne({ _id: otherId }) : null)?.name ?? "Chat";
  }

  const d = await getDb();
  const raw = await d.collection("chatMessages").find({ chatKey: key }).sort({ createdAt: 1 }).limit(100).toArray();
  const um = await userMapFor(raw.map((m) => m.authorId as ObjectId));
  const messages = raw.map((m) => {
    const author = um.get((m.authorId as ObjectId).toString());
    return {
      id: m._id.toString(),
      authorId: (m.authorId as ObjectId).toString(),
      author: author ? userDTO(author) : undefined,
      text: m.text as string,
      createdAt: (m.createdAt as Date).toISOString(),
    };
  });
  return json({ chat: { id: key, kind, title }, messages });
}
