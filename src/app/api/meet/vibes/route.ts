import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const docs = await d.collection("vibes").find({}).limit(24).toArray();
  const vibes = docs.map((v) => ({
    id: String(v._id),
    title: v.title as string,
    topic: (v.topic as string) ?? "",
    neighborhood: (v.neighborhood as string) ?? "Nearby",
    live: ((v.participants as string[]) ?? []).length,
  }));
  // Busiest rooms first - that is where the energy is.
  vibes.sort((a, b) => b.live - a.live);
  return NextResponse.json({ vibes });
}
