// One-off: older seeds stored post likes / authorId and comment postId / authorId as ObjectIds.
// The app keys them by string, so those comments never loaded and likes were miscounted.
// Run: npx tsx scripts/normalize-post-ids.ts
import { MongoClient, ObjectId, type Document } from "mongodb";

const s = (v: unknown) => (v instanceof ObjectId ? String(v) : v);
async function main() {
  const c = new MongoClient(process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/spot");
  await c.connect();
  const d = c.db();
  let n = 0;
  for await (const p of d.collection("posts").find({ $or: [{ authorId: { $type: "objectId" } }, { likes: { $elemMatch: { $type: "objectId" } } }] })) {
    const likes = [...new Set(((p.likes as unknown[]) ?? []).map((x) => String(s(x))))];
    await d.collection("posts").updateOne({ _id: p._id }, { $set: { authorId: String(s(p.authorId)), likes } });
    n++;
  }
  const r = await d.collection("comments").find({ $or: [{ postId: { $type: "objectId" } }, { authorId: { $type: "objectId" } }] }).toArray();
  for (const x of r as Document[]) await d.collection("comments").updateOne({ _id: x._id }, { $set: { postId: String(s(x.postId)), authorId: String(s(x.authorId)) } });
  console.log(`posts fixed: ${n}, comments fixed: ${r.length}`);
  await c.close();
}
main();
