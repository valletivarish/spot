import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { userDTO } from "@/lib/enrich";
import { json, fail } from "@/lib/api";

export async function POST(req: Request, ctx: RouteContext<"/api/chats/[key]/messages">) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const { key } = await ctx.params;
  const { text } = await req.json().catch(() => ({}));
  if (!text?.trim()) return fail("Empty message");

  const d = await getDb();
  const doc = { chatKey: key, authorId: user._id!, text: String(text).slice(0, 1000), createdAt: new Date() };
  const r = await d.collection("chatMessages").insertOne(doc);
  return json({
    message: { id: r.insertedId.toString(), authorId: user._id!.toString(), author: userDTO(user), text: doc.text, createdAt: doc.createdAt.toISOString() },
  }, { status: 201 });
}
