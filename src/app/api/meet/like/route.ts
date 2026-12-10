import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { notify } from "@/lib/notify";

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { postId } = await req.json().catch(() => ({}));
  if (!postId || !ObjectId.isValid(postId)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const myId = String(me._id);
  const post = await d.collection("posts").findOne({ _id: new ObjectId(postId) });
  if (!post) return NextResponse.json({ error: "not found" }, { status: 404 });
  const liked = ((post.likes as string[]) ?? []).includes(myId);
  await d.collection("posts").updateOne(
    { _id: new ObjectId(postId) },
    (liked ? { $pull: { likes: myId } } : { $addToSet: { likes: myId } }) as never
  );
  if (!liked && post.authorId) await notify(post.authorId, "like", `${me.name} liked your post`, "/meet", me._id);
  return NextResponse.json({ liked: !liked });
}
