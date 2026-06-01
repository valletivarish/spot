import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { vibeDTO, userMapFor } from "@/lib/enrich";
import type { Vibe } from "@/lib/types";

export async function GET() {
  const cols = await db();
  const docs = await cols.vibes.find({ active: true }).sort({ createdAt: -1 }).limit(40).toArray();
  docs.sort((a, b) => (b.participants?.length ?? 0) - (a.participants?.length ?? 0));
  const um = await userMapFor(docs.map((v) => v.hostId));
  return json({ vibes: docs.map((v) => vibeDTO(v, um)) });
}

export async function POST(req: Request) {
  const viewer = await getCurrentUser();
  if (!viewer) return fail("Sign in to start a vibe", 401);
  const b = await req.json().catch(() => ({}));
  if (!b.title) return fail("Give your vibe a title");

  const cols = await db();
  const vibe: Vibe = {
    title: b.title,
    topic: b.topic,
    hostId: viewer._id!,
    neighborhood: viewer.neighborhood ?? "HSR Layout",
    city: viewer.city ?? "Bengaluru",
    access: b.access ?? "public",
    participants: [viewer._id!],
    emoji: b.emoji ?? undefined,
    active: true,
    createdAt: new Date(),
  };
  const r = await cols.vibes.insertOne(vibe);
  const um = await userMapFor([viewer._id]);
  return json({ vibe: vibeDTO({ ...vibe, _id: r.insertedId }, um) }, { status: 201 });
}
