import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { portraitFor } from "@/lib/photos";

const CAT: Record<string, string> = Object.fromEntries(
  (DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label])
);
const pretty = (id: string) => CAT[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const g = await d.collection("groups").findOne({ _id: new ObjectId(id) });
  if (!g) return NextResponse.json({ error: "not found" }, { status: 404 });

  const myId = String(me._id);
  const members = (g.members as { userId: string; role: string }[]) ?? [];
  const ids = members.map((m) => m.userId);
  const users = await d.collection("users").find({ _id: { $in: ids.map((x) => new ObjectId(x)) } }).toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  return NextResponse.json({
    id: String(g._id),
    name: g.name,
    category: pretty(g.category as string),
    neighborhood: g.neighborhood ?? "Nearby",
    description: g.description ?? "",
    womenOnly: Boolean(g.womenOnly),
    memberCount: members.length,
    joined: members.some((m) => m.userId === myId),
    members: members.slice(0, 24).map((m) => {
      const u = byId.get(m.userId);
      return {
        id: m.userId,
        name: u?.name ?? "Member",
        role: m.role,
        photo: portraitFor(u?.avatarSeed ?? m.userId, u?.gender as string),
      };
    }),
  });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const { action } = await req.json().catch(() => ({}));
  const d = await getDb();
  const myId = String(me._id);

  if (action === "leave") {
    await d.collection("groups").updateOne({ _id: new ObjectId(id) }, { $pull: { members: { userId: myId } } } as never);
    return NextResponse.json({ joined: false });
  }
  await d.collection("groups").updateOne({ _id: new ObjectId(id) }, { $pull: { members: { userId: myId } } } as never);
  await d.collection("groups").updateOne(
    { _id: new ObjectId(id) },
    { $push: { members: { userId: myId, role: "member", joinedAt: new Date(), attendance: 0 } } } as never
  );
  return NextResponse.json({ joined: true });
}
