import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { postDTO, userMapFor } from "@/lib/enrich";
import type { Post } from "@/lib/types";

export async function GET(req: Request) {
  const scope = new URL(req.url).searchParams.get("scope") ?? "nearby";
  const viewer = await getCurrentUser();
  const cols = await db();

  const filter: Record<string, unknown> = {};
  // "Nearby" = your city's feed; following/latest show the wider feed.
  if (scope === "nearby" && viewer?.city) filter.city = viewer.city;
  else if (scope === "following") filter.authorId = { $in: viewer?.following ?? [] };

  const docs = await cols.posts.find(filter).sort({ createdAt: -1 }).limit(40).toArray();
  const um = await userMapFor(docs.map((p) => p.authorId));
  return json({ posts: docs.map((p) => postDTO(p, um, viewer?._id?.toString())) });
}

export async function POST(req: Request) {
  const viewer = await getCurrentUser();
  if (!viewer) return fail("Sign in to post", 401);
  const b = await req.json().catch(() => ({}));
  if (!b.text && !b.photoSeed && !b.poll) return fail("Write something first");

  const cols = await db();
  const post: Post = {
    authorId: viewer._id!,
    kind: b.kind ?? "text",
    text: b.text,
    photoSeed: b.photoSeed,
    poll: Array.isArray(b.poll) ? b.poll.map((t: string) => ({ text: t, votes: [] })) : undefined,
    checkinVenueName: b.checkinVenueName,
    neighborhood: viewer.neighborhood ?? "HSR Layout",
    city: viewer.city ?? "Bengaluru",
    likes: [],
    commentCount: 0,
    scope: "nearby",
    createdAt: new Date(),
  };
  const r = await cols.posts.insertOne(post);
  const um = await userMapFor([viewer._id]);
  return json({ post: postDTO({ ...post, _id: r.insertedId }, um, viewer._id!.toString()) }, { status: 201 });
}
