import { Binary, ObjectId, type Db } from "mongodb";
import sharp from "sharp";

// Profile photos live in their own collection, one row each, and are served by /api/photos/[id].
// The browser crops and re-encodes to JPEG first (which also drops the GPS a phone tucks into a photo).
export const MAX_DATING_PHOTOS = 6;
export const MAX_PHOTO_BYTES = 1_200_000;
export type PhotoKind = "profile" | "dating";

/** The JPEG bytes inside a data URL, or why it can't be used. */
export function readJpeg(input: unknown): { bytes: Buffer } | { error: string } {
  if (typeof input !== "string") return { error: "Add a photo" };
  if (input.length > MAX_PHOTO_BYTES * 1.4) return { error: "That photo is too big" };
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+=*)$/.exec(input);
  if (!m) return { error: "That photo couldn't be read" };
  const bytes = Buffer.from(m[1], "base64");
  if (bytes.length > MAX_PHOTO_BYTES) return { error: "That photo is too big" };
  // the label can lie; a JPEG starts FF D8 FF
  if (bytes.length < 500 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return { error: "That photo couldn't be read" };
  return { bytes };
}

export async function savePhoto(d: Db, userId: string, kind: PhotoKind, bytes: Buffer): Promise<string> {
  const r = await d.collection("photos").insertOne({ userId, kind, data: new Binary(bytes), createdAt: new Date() });
  return String(r.insertedId);
}

export async function dropPhotos(d: Db, userId: string, ids: string[]) {
  const ok = ids.filter((x) => ObjectId.isValid(x)).map((x) => new ObjectId(x));
  if (ok.length) await d.collection("photos").deleteMany({ _id: { $in: ok }, userId });
}

/** The 320px copy of a photo, made the first time someone asks for it and kept beside the original. */
export async function smallCopy(d: Db, id: ObjectId, full: Buffer): Promise<Uint8Array> {
  const small = await sharp(full).rotate().resize({ width: 320, withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
  await d.collection("photos").updateOne({ _id: id }, { $set: { small: new Binary(small) } });
  return small;
}
