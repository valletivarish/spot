import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/config";

const CAT: Record<string, string> = Object.fromEntries(
  (DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label])
);
const pretty = (id: string) => CAT[id] ?? id.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const myId = String(me._id);
  const docs = await d.collection("groups").find({}).limit(24).toArray();

  const groups = docs.map((g) => {
    const members = (g.members as { userId: string }[]) ?? [];
    return {
      id: String(g._id),
      name: g.name as string,
      category: pretty(g.category as string),
      neighborhood: (g.neighborhood as string) ?? "Nearby",
      description: (g.description as string) ?? "",
      memberCount: members.length,
      joined: members.some((m) => m.userId === myId),
      womenOnly: Boolean(g.womenOnly),
    };
  });

  return NextResponse.json({ groups });
}
