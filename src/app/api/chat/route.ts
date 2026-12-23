import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { datingPhotoOf, photoOf } from "@/lib/photos";
import { hiddenFor } from "@/lib/dating";

// List the signed-in user's conversations, newest first. Optional ?kind=friends|dating.
export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const myId = String(me._id);
  const kind = new URL(req.url).searchParams.get("kind");

  const d = await getDb();
  const q: Record<string, unknown> = { members: myId, closed: { $ne: true } };
  if (kind === "friends" || kind === "dating") q.kind = kind;
  const hidden = await hiddenFor(d, me);
  const convos = (await d.collection("convos").find(q).sort({ lastMessageAt: -1 }).limit(60).toArray()).filter(
    (c) => !(c.members as string[]).some((m) => m !== myId && hidden.has(m))
  );

  const otherIds = convos
    .map((c) => (c.members as string[]).find((m) => m !== myId))
    .filter(Boolean) as string[];
  const users = await d
    .collection("users")
    .find({ _id: { $in: otherIds.map((o) => new ObjectId(o)) } })
    .toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  const list = convos.map((c) => {
    const oid = (c.members as string[]).find((m) => m !== myId)!;
    const u = byId.get(oid);
    return {
      id: String(c._id),
      kind: c.kind as string,
      other: {
        name: u?.name ?? "Someone",
        neighborhood: u?.neighborhood ?? "",
        photo: c.kind === "dating" ? datingPhotoOf(u) : photoOf(u),
      },
      lastText: (c.lastText as string) ?? "",
      lastMessageAt: c.lastMessageAt ?? null,
      // no per-user read receipts yet: "their turn to reply" stands in for unread
      lastFromThem: Boolean(c.lastFrom && c.lastFrom !== myId),
    };
  });

  return NextResponse.json({ convos: list });
}
