import { NextResponse } from "next/server";
import { postsFor, viewerOf } from "@/lib/audience";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { notify } from "@/lib/notify";

// Sets my like on a post. The client says what it wants ({liked: true|false}), so racing
// taps can't flip it the wrong way. Without `liked` it toggles (older clients).
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { postId: raw, liked: want } = (await req.json().catch(() => null)) ?? {};
  const postId = cleanId(raw);
  if (!postId) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  const myId = String(me._id);
  const post = await d.collection("posts").findOne({ $and: [{ _id: new ObjectId(postId) }, postsFor(await viewerOf(d, me))] }, { projection: { authorId: 1, likes: 1 } });
  if (!post) return NextResponse.json({ error: "not found" }, { status: 404 });
  const had = ((post.likes as string[]) ?? []).includes(myId);
  const liked = typeof want === "boolean" ? want : !had;
  if (liked === had) return NextResponse.json({ liked });
  await d.collection("posts").updateOne(
    { _id: post._id },
    (liked ? { $addToSet: { likes: myId } } : { $pull: { likes: myId } }) as never
  );
  // one notification per person per post, however often they unlike and like again
  if (liked && post.authorId) {
    const href = `/meet?post=${postId}`;
    const already = await d.collection("notifications").findOne({ kind: "like", href, actorId: me._id }, { projection: { _id: 1 } });
    if (!already) await notify(String(post.authorId), "like", `${me.name} liked your post`, href, me._id);
  }
  return NextResponse.json({ liked });
}
