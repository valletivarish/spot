import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { photoUrl } from "@/lib/photos";
import { MAX_DATING_PHOTOS, MAX_PHOTO_BYTES, dropPhotos, readJpeg, savePhoto } from "@/lib/photoStore";

type Mine = { photoId?: string; datingPhotoIds?: string[] };
const view = (u: Mine) => ({
  profile: u.photoId ? photoUrl(u.photoId) : null,
  dating: (u.datingPhotoIds ?? []).map((id) => ({ id, url: photoUrl(id) })),
});

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(view(me as Mine));
}

/** Add a photo: { kind: "profile" | "dating", image: <jpeg data URL> }. A new profile photo replaces the old one. */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // turned away on its stated size, before reading it all in; readJpeg checks the real size after
  if (Number(req.headers.get("content-length")) > MAX_PHOTO_BYTES * 1.4 + 1000) return NextResponse.json({ error: "That photo is too big" }, { status: 413 });
  const b = (await req.json().catch(() => null)) ?? {};
  const kind = b.kind === "dating" ? "dating" : b.kind === "profile" ? "profile" : null;
  if (!kind) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const img = readJpeg(b.image);
  if ("error" in img) return NextResponse.json({ error: img.error }, { status: 400 });

  const d = await getDb();
  const myId = String(me._id);
  const _id = new ObjectId(myId);
  const users = d.collection("users");
  const id = await savePhoto(d, myId, kind, img.bytes);
  if (kind === "profile") {
    const before = await users.findOneAndUpdate({ _id }, { $set: { photoId: id } });
    if (before?.photoId) await dropPhotos(d, myId, [String(before.photoId)]);
  } else {
    // the limit is part of the write, so two uploads at once can't both take the last place
    const r = await users.updateOne({ _id, [`datingPhotoIds.${MAX_DATING_PHOTOS - 1}`]: { $exists: false } }, { $push: { datingPhotoIds: id } } as never);
    if (!r.modifiedCount) {
      await dropPhotos(d, myId, [id]);
      return NextResponse.json({ error: `You can have up to ${MAX_DATING_PHOTOS} photos` }, { status: 409 });
    }
  }
  return NextResponse.json(view((await users.findOne({ _id }, { projection: { photoId: 1, datingPhotoIds: 1 } })) as Mine));
}
