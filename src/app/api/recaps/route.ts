import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { recapDTO, userMapFor } from "@/lib/enrich";
import type { Recap } from "@/lib/types";

export async function GET() {
  const cols = await db();
  const docs = await cols.recaps.find({}).sort({ createdAt: -1 }).limit(40).toArray();
  const um = await userMapFor(docs.map((r) => r.authorId));
  return json({ recaps: docs.map((r) => recapDTO(r, um)) });
}

export async function POST(req: Request) {
  const viewer = await getCurrentUser();
  if (!viewer) return fail("Sign in to share a recap", 401);
  const b = await req.json().catch(() => ({}));
  if (!b.photoSeed) return fail("Choose a photo first");

  const cols = await db();
  const recap: Recap = {
    authorId: viewer._id!,
    activityId: b.activityId ? new ObjectId(b.activityId) : undefined,
    caption: b.caption,
    photoSeed: b.photoSeed,
    neighborhood: viewer.neighborhood ?? "HSR Layout",
    city: viewer.city ?? "Bengaluru",
    likes: [],
    createdAt: new Date(),
  };
  const r = await cols.recaps.insertOne(recap);
  const um = await userMapFor([viewer._id]);
  return json({ recap: recapDTO({ ...recap, _id: r.insertedId }, um) }, { status: 201 });
}
