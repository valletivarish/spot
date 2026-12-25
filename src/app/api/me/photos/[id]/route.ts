import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { datingStatus } from "@/lib/datingAccess";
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

async function change(id: string, what: "first" | "delete") {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { photoId, datingPhotoIds = [] } = me as Mine;
  const d = await getDb();
  const _id = new ObjectId(String(me._id));
  let dating = datingPhotoIds;
  let profile = photoId;
  if (what === "delete" && id === photoId) {
    await d.collection("users").updateOne({ _id }, { $unset: { photoId: "" } });
    profile = undefined;
  } else if (dating.includes(id)) {
    if (what === "delete" && dating.length === 1 && datingStatus(me) !== "new")
      return NextResponse.json({ error: "Dating needs at least one photo. Add another before removing this" }, { status: 409 });
    dating = [...(what === "first" ? [id] : []), ...dating.filter((x) => x !== id)];
    await d.collection("users").updateOne({ _id }, { $set: { datingPhotoIds: dating } });
  } else return NextResponse.json({ error: "not found" }, { status: 404 });
  if (what === "delete") await dropPhotos(d, String(me._id), [id]);
  return NextResponse.json({ profile: profile ? photoUrl(profile) : null, dating: dating.map((x) => ({ id: x, url: photoUrl(x) })) });
}
