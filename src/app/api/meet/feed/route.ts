import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { portraitFor } from "@/lib/photos";

function ago(d?: Date | string) {
  if (!d) return "now";
  const t = new Date(d).getTime();
  const mins = Math.floor((Date.now() - t) / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const myId = String(me._id);
  const d = await getDb();

  // The board is for what's happening now: posts older than 30 days drop off.
  const posts = await d
    .collection("posts")
    .find({ createdAt: { $gte: new Date(Date.now() - 30 * 864e5) } })
    .sort({ createdAt: -1 })
    .limit(40)
    .toArray();
  const authorIds = [...new Set(posts.map((p) => String(p.authorId)))];
  const users = await d.collection("users").find({ _id: { $in: authorIds.map((a) => new ObjectId(a)) } }).toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  const postIds = posts.map((p) => String(p._id));
  const comments = await d.collection("comments").find({ postId: { $in: postIds } }).toArray();
  const commentCount = new Map<string, number>();
  for (const c of comments) commentCount.set(String(c.postId), (commentCount.get(String(c.postId)) ?? 0) + 1);

  const feed = posts.map((p) => {
    const a = byId.get(String(p.authorId));
    const likes = (p.likes as string[]) ?? [];
    const poll = p.poll as { options: string[]; votes: Record<string, number> } | undefined;
    const pollOut = poll
      ? {
          options: poll.options,
          counts: poll.options.map((_, i) => Object.values(poll.votes ?? {}).filter((v) => v === i).length),
          total: Object.keys(poll.votes ?? {}).length,
          myVote: (poll.votes ?? {})[myId] ?? null,
        }
      : null;
    return {
      id: String(p._id),
      kind: (p.kind as string) ?? "text",
      text: (p.text as string) ?? "",
      photoSeed: (p.photoSeed as string) ?? null,
      image: (p.image as string) ?? null,
      poll: pollOut,
      venue: (p.venue as string) ?? null,
      neighborhood: (p.neighborhood as string) ?? "",
      author: {
        id: String(p.authorId),
        name: a?.name ?? "Someone",
        photo: portraitFor(a?.avatarSeed ?? String(p.authorId), a?.gender as string),
      },
      likeCount: likes.length,
      likedByMe: likes.includes(myId),
      commentCount: commentCount.get(String(p._id)) ?? 0,
      ago: ago(p.createdAt as Date),
    };
  });

  return NextResponse.json({ feed });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const text = String(body.text ?? "").trim();
  const image = typeof body.image === "string" && body.image.startsWith("data:image") ? body.image.slice(0, 3_000_000) : "";
  const pollOptions = Array.isArray(body.poll) ? body.poll.map((o: unknown) => String(o).trim()).filter(Boolean).slice(0, 4) : [];
  const venue = typeof body.venue === "string" ? body.venue.trim().slice(0, 80) : "";
  if (!text && !image && pollOptions.length < 2 && !venue) return NextResponse.json({ error: "empty" }, { status: 400 });
  const d = await getDb();
  const doc: Record<string, unknown> = {
    authorId: String(me._id),
    kind: "text",
    text: text.slice(0, 600),
    image,
    neighborhood: me.neighborhood ?? "",
    city: me.city ?? "",
    likes: [] as string[],
    createdAt: new Date(),
  };
  if (pollOptions.length >= 2) {
    doc.kind = "poll";
    doc.poll = { options: pollOptions, votes: {} as Record<string, number> };
  } else if (venue) {
    doc.kind = "checkin";
    doc.venue = venue;
  } else if (image) {
    doc.kind = "image";
  }
  const r = await d.collection("posts").insertOne(doc);
  return NextResponse.json({ id: String(r.insertedId) });
}
