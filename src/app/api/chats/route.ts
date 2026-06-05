import type { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { userMapFor } from "@/lib/enrich";
import { json, fail } from "@/lib/api";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const cols = await db();
  const d = await getDb();
  const chatMessages = d.collection("chatMessages");
  const me = user._id!.toString();

  const groups = await cols.groups.find({ "members.userId": user._id }).toArray();
  const acts = await cols.activities
    .find({ "rsvps.userId": user._id, status: "active", startAt: { $gte: new Date(Date.now() - 7 * 86400e3) } })
    .toArray();
  // DMs / matches (waves + dating) live in cols.chats; their messages are keyed dm_<id>.
  const dms = await cols.chats.find({ kind: "dm", memberIds: user._id! }).toArray();
  const otherIds = dms.map((c) => c.memberIds.find((id) => id.toString() !== me)).filter(Boolean) as ObjectId[];
  const um = await userMapFor(otherIds);

  const entries = [
    ...groups.map((g) => ({ id: `group_${g._id!.toString()}`, kind: "group", title: g.name, subtitle: `${g.members?.length ?? 0} members`, seed: g.coverSeed })),
    ...acts.map((a) => ({ id: `activity_${a._id!.toString()}`, kind: "activity", title: a.title, subtitle: a.venueName ?? a.neighborhood, seed: a.coverSeed })),
    ...dms.map((c) => {
      const otherId = c.memberIds.find((id) => id.toString() !== me);
      const other = otherId ? um.get(otherId.toString()) : undefined;
      return { id: `dm_${c._id!.toString()}`, kind: "dm", title: other?.name ?? "Chat", subtitle: "Direct message", seed: other?.avatarSeed ?? c._id!.toString() };
    }),
  ];

  const chats = await Promise.all(
    entries.map(async (e) => {
      const last = await chatMessages.find({ chatKey: e.id }).sort({ createdAt: -1 }).limit(1).toArray();
      const lm = last[0] as { text?: string; createdAt?: Date } | undefined;
      return { ...e, lastMessage: lm?.text, lastMessageAt: lm?.createdAt?.toISOString() };
    })
  );
  chats.sort((a, b) => (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""));
  return json({ chats });
}
