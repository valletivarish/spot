import { postsFor, viewerOf } from "@/lib/audience";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const postId = String(body.postId ?? "");
  const option = Number(body.option);
  if (!ObjectId.isValid(postId) || !Number.isInteger(option) || option < 0) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const d = await getDb();
  const post = await d.collection("posts").findOne({ $and: [{ _id: new ObjectId(postId) }, postsFor(await viewerOf(d, me))] });
  const poll = post?.poll as { options: string[]; votes: Record<string, number> } | undefined;
  if (!poll || option >= poll.options.length) {
    return NextResponse.json({ error: "no poll" }, { status: 404 });
  }
  const myId = String(me._id);
  await d.collection("posts").updateOne(
    { _id: new ObjectId(postId) },
    { $set: { [`poll.votes.${myId}`]: option } }
  );
  const votes = { ...(poll.votes ?? {}), [myId]: option };
  return NextResponse.json({
    counts: poll.options.map((_, i) => Object.values(votes).filter((v) => v === i).length),
    total: Object.keys(votes).length,
    myVote: option,
  });
}
