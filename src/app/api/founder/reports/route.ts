import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { notify } from "@/lib/notify";
import { datingPhotosOf, photoOf } from "@/lib/photos";
import { dropPhotos } from "@/lib/photoStore";

async function requireFounder() {
  const me = await getCurrentUser();
  return me?._id && (me.roles ?? []).includes("founder") ? me : null;
}

// Open reports, one card per person, the most-reported first.
export async function GET() {
  if (!(await requireFounder())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const d = await getDb();
  const rows = await d.collection("reports").find({ status: "open", targetId: { $type: "string" } }).sort({ createdAt: -1 }).limit(300).toArray();
  const by = new Map<string, { reasons: string[]; from: Set<string>; at: Date }>();
  for (const r of rows) {
    const id = r.targetId.toLowerCase(); // older reports could store an id in upper case
    const e = by.get(id) ?? { reasons: [], from: new Set<string>(), at: r.createdAt as Date };
    e.reasons.push(String(r.reason));
    e.from.add(String(r.fromId));
    by.set(id, e);
  }
  const ids = [...by.keys()].filter((x) => ObjectId.isValid(x));
  const users = await d.collection("users").find({ _id: { $in: ids.map((x) => new ObjectId(x)) } }).toArray();
  return NextResponse.json({
    reports: users
      .map((u) => {
        const e = by.get(String(u._id))!;
        return {
          id: String(u._id),
          name: u.name || "No name",
          photo: photoOf(u),
          hasPhoto: Boolean(u.photoId) || Boolean(u.datingPhotoIds?.length),
          datingPhotos: datingPhotosOf(u),
          reasons: [...new Set(e.reasons)],
          reporters: e.from.size,
          at: e.at,
        };
      })
      .sort((a, b) => b.reporters - a.reporters),
  });
}

// { userId, action: "dismiss" | "remove-photos" }. Removing photos also takes them out of Discover until they add a real one.
export async function POST(req: Request) {
  const me = await requireFounder();
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { action, ...b } = (await req.json().catch(() => null)) ?? {};
  const userId = cleanId(b.userId);
  if (!userId || !["dismiss", "remove-photos"].includes(action)) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const d = await getDb();
  const open = { targetId: userId, status: "open" }, anyCase = { locale: "en", strength: 2 }; // older rows may hold the id in upper case
  // someone already dealt with it: a stale tap mustn't take down photos added since
  if (!(await d.collection("reports").findOne(open, { projection: { _id: 1 }, collation: anyCase }))) return NextResponse.json({ error: "Already reviewed" }, { status: 409 });
  if (action === "remove-photos") {
    const u = await d.collection("users").findOneAndUpdate({ _id: new ObjectId(userId) }, { $unset: { photoId: "", datingPhotoIds: "" } });
    if (!u) return NextResponse.json({ error: "not found" }, { status: 404 });
    await dropPhotos(d, userId, [u.photoId, ...(u.datingPhotoIds ?? [])].filter(Boolean).map(String));
    await notify(userId, "photo", "Your photos were removed after a report. Add a clear photo of yourself", "/meet/you/edit");
  }
  await d.collection("reports").updateMany(open, { $set: { status: action === "dismiss" ? "dismissed" : "actioned", reviewedBy: String(me._id), reviewedAt: new Date() } }, { collation: anyCase });
  await d.collection("audit").insertOne({ kind: "report_review", userId, action, by: String(me._id), at: new Date() });
  return NextResponse.json({ ok: true });
}
