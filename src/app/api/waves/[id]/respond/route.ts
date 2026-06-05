import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { acceptWave } from "@/lib/waves";

// Accept (opens the DM) or ignore an incoming wave. Recipient only.
export async function POST(req: Request, ctx: RouteContext<"/api/waves/[id]/respond">) {
  const me = await getCurrentUser();
  if (!me) return fail("Sign in", 401);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const cols = await db();
  const wave = await cols.waves.findOne({ _id: new ObjectId(id) });
  if (!wave) return fail("Not found", 404);
  if (wave.toId.toString() !== me._id!.toString()) return fail("Not your wave", 403);
  if (wave.status !== "pending") return json({ status: wave.status, chatId: wave.chatId?.toString() });

  const action = String((await req.json().catch(() => ({})))?.action);
  if (action === "accept") {
    const chatId = await acceptWave(cols, wave._id!, wave.fromId, wave.toId, wave.message);
    await cols.notifications.insertOne({
      _id: new ObjectId(), userId: wave.fromId, kind: "wave_accepted",
      text: `${me.name} waved back. Say hi!`, href: `/chats/dm_${chatId}`, read: false, createdAt: new Date(),
    });
    return json({ status: "accepted", chatId });
  }
  if (action === "ignore") {
    await cols.waves.updateOne({ _id: wave._id }, { $set: { status: "ignored", respondedAt: new Date() } });
    return json({ status: "ignored" });
  }
  return fail("Unknown action");
}
