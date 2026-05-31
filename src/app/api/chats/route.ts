import { db } from "@/lib/collections";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in", 401);
  const cols = await db();
  const d = await getDb();
  const chatMessages = d.collection("chatMessages");

  const groups = await cols.groups.find({ "members.userId": user._id }).toArray();
  const acts = await cols.activities
    .find({ "rsvps.userId": user._id, status: "active", startAt: { $gte: new Date(Date.now() - 7 * 86400e3) } })
    .toArray();

  const entries = [
    ...groups.map((g) => ({ id: `group_${g._id!.toString()}`, kind: "group", title: g.name, subtitle: `${g.members?.length ?? 0} members`, seed: g.coverSeed })),
    ...acts.map((a) => ({ id: `activity_${a._id!.toString()}`, kind: "activity", title: a.title, subtitle: a.venueName ?? a.neighborhood, seed: a.coverSeed })),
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
