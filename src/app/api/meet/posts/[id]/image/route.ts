import { postsFor, viewerOf } from "@/lib/audience";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";

// A post's uploaded photo as real image bytes, so the feed JSON carries a URL instead of
// megabytes of base64, and the browser caches each photo (posts are never edited).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return new Response(null, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return new Response(null, { status: 400 });
  const d = await getDb();
  const post = await d.collection("posts").findOne({ $and: [{ _id: new ObjectId(id) }, postsFor(await viewerOf(d, me))] }, { projection: { image: 1 } });
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec((post?.image as string) ?? "");
  if (!m) return new Response(null, { status: 404 });
  return new Response(Buffer.from(m[2], "base64"), {
    headers: { "content-type": m[1], "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff" },
  });
}
