import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { facesFor, prettyTopic } from "./faces";

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const docs = await d.collection("vibes").find(me.city ? { city: me.city } : {}).limit(24).toArray();
  const faces = await facesFor(docs.map((v) => (v.participants as unknown[]) ?? []));
  const vibes = docs.map((v, i) => ({
    id: String(v._id),
    title: v.title as string,
    topic: prettyTopic(v.topic),
    neighborhood: (v.neighborhood as string) ?? "Nearby",
    live: ((v.participants as string[]) ?? []).length,
    faces: faces[i],
  }));
  // Busiest rooms first - that is where the energy is.
  vibes.sort((a, b) => b.live - a.live);
  return NextResponse.json({ vibes });
}
