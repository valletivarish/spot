import { reachOf } from "@/lib/reach";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { hiddenFor } from "@/lib/dating";
import { activeNow, facesFor, prettyTopic } from "./faces";

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const docs = await d.collection("vibes").find({ city: { $in: await reachOf(d, me) }, active: { $ne: false } }).limit(100).toArray();
  const faces = await facesFor(docs.map((v) => (v.participants as unknown[]) ?? []), await hiddenFor(d, me));
  const now = await activeNow(docs.map((v) => String(v._id)));
  const vibes = docs.map((v, i) => ({
    id: String(v._id),
    title: v.title as string,
    topic: prettyTopic(v.topic),
    neighborhood: (v.neighborhood as string) ?? "Nearby",
    live: now.get(String(v._id)) ?? 0,
    faces: faces[i],
  }));
  // Busiest rooms first - that is where the energy is.
  vibes.sort((a, b) => b.live - a.live);
  return NextResponse.json({ vibes: vibes.slice(0, 24) });
}
