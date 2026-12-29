import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { photoUrl } from "@/lib/photos";
import { dropPhotos } from "@/lib/photoStore";

type Mine = { photoId?: string; datingPhotoIds?: string[] };

/** Make a Dating photo the first one, the one on your card. */
export async function PATCH(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return change((await params).id, "first");
}
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return change((await params).id, "delete");
}

// Every change is made to the list as it is in the database, never to the copy read earlier, so two quick
// taps (or a delete during an upload) can't bring a photo back or lose one.
async function change(raw: string, what: "first" | "delete") {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId(raw);
  if (!id) return NextResponse.json({ error: "not found" }, { status: 404 });
  const _id = new ObjectId(String(me._id));
  const d = await getDb();
  const users = d.collection("users");
  let done: boolean;
  if (what === "first") {
    const rest = { $filter: { input: "$datingPhotoIds", cond: { $ne: ["$$this", id] } } };
    done = !!(await users.updateOne({ _id, datingPhotoIds: id }, [{ $set: { datingPhotoIds: { $concatArrays: [[id], rest] } } }])).matchedCount;
  } else {
    done =
      !!(await users.updateOne({ _id, photoId: id }, { $unset: { photoId: "" } })).matchedCount ||
      // in Dating you keep at least one: only pulled while there's a second
      !!(await users.updateOne({ _id, datingPhotoIds: id, $or: [{ datingJoinedAt: { $exists: false } }, { "datingPhotoIds.1": { $exists: true } }] }, { $pull: { datingPhotoIds: id } } as never)).matchedCount;
    if (done) await dropPhotos(d, String(me._id), [id]);
  }
  const { photoId, datingPhotoIds = [] } = ((await users.findOne({ _id }, { projection: { photoId: 1, datingPhotoIds: 1 } })) ?? {}) as Mine;
  if (!done)
    return datingPhotoIds.includes(id)
      ? NextResponse.json({ error: "Dating needs at least one photo. Add another before removing this" }, { status: 409 })
      : NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ profile: photoId ? photoUrl(photoId) : null, dating: datingPhotoIds.map((x) => ({ id: x, url: photoUrl(x) })) });
}
