// Seeds everyday "daily routine" posts for the Friends feed and recounts commentCount on
// every post. Idempotent: earlier routine seeds (seed: "routine") are replaced.
// Run: pnpm tsx scripts/seed-routines.ts
import { MongoClient, ObjectId } from "mongodb";

const u = (id: string) => `https://images.unsplash.com/photo-${id}?w=1080&q=80&auto=format&fit=crop`;
// [hours ago, moment, caption, photo id or null]
const POSTS: [number, string, string, string | null][] = [
  [1, "night", "Old City lights hit different after 10", "1760782066513-efa92ad79646"],
  [2, "eats", "Evening samosa break, the stall near the bus stop never misses", "1601050690597-df0568f70950"],
  [4, "move", "Took the long way home and ended up at Charminar", "1770021601385-af0bf0136762"],
  [6, "work", "Working from a cafe today. Wifi is slow, coffee is not", "1522202176988-66273c2fd55f"],
  [8, "workout", "Leg day done. Taking the lift for the rest of the week", "1517836357463-d25dfeac3438"],
  [10, "morning", "Second cutting chai of the morning, no regrets", "1619581073186-5b4ae1b0caad"],
  [12, "morning", "5k before the city woke up", "1560581585-b41c47951d13"],
  [14, "morning", "Rooftop yoga before the heat kicks in", "1549951490-363c7e240302"],
  [20, "night", "Watching the sky go orange from the terrace", "1787044050216-19d30c0aeaf5"],
  [28, "eats", "Sunday thali at home. Mom outdid herself", "1589778655375-3e622a9fc91c"],
  [32, "move", "Sunday ride, 40 km and one flat tyre", "1735216228027-fe31c23474ce"],
  [40, "workout", "Battle ropes are a scam, my arms are gone", "1758875569612-94d5e0f1a35f"],
  [50, "morning", "Chai first, then emails", "1762708156343-26472227daeb"],
  [60, "eats", "Bread run before work, the whole lane smells like this", "1608198093002-ad4e005484ec"],
  [72, "night", "Picked up sweets on the way home. For the family, obviously", "1758910536889-43ce7b3199fd"],
  [80, "work", "Team lunch turned into a two hour planning session", "1520881363902-a0ff4e722963"],
];
const COMMENTS = ["Where is this?", "Need to try this", "Count me in next time", "This is the way", "Same time tomorrow?", "Jealous", "Saving this spot"];

async function main() {
  const c = await MongoClient.connect(process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/spot");
  const d = c.db();
  const city = process.argv[2] ?? "Hyderabad";
  const people = await d.collection("users").find({ city, name: { $exists: true } }, { projection: { neighborhood: 1 } }).toArray();
  if (people.length < 3) throw new Error(`not enough users in ${city}`);

  const old = await d.collection("posts").find({ seed: "routine" }, { projection: { _id: 1 } }).toArray();
  await d.collection("comments").deleteMany({ postId: { $in: old.map((p) => String(p._id)) } });
  await d.collection("posts").deleteMany({ seed: "routine" });

  const now = Date.now();
  for (const [k, [h, moment, text, photo]] of POSTS.entries()) {
    const author = people[(k * 8 + 1) % people.length]; // 8 and 21 share no factor, so consecutive posts get different authors
    const others = people.filter((p) => !p._id.equals(author._id));
    const likes = others.filter((_, i) => (i + k) % 3 !== 0).slice(0, 3 + (k * 5) % 9).map((p) => String(p._id));
    const _id = new ObjectId();
    const createdAt = new Date(now - h * 3600e3);
    const comments = others.slice(k % 4, (k % 4) + (k % 3)).map((p, i) => ({
      postId: String(_id),
      authorId: String(p._id),
      text: COMMENTS[(k + i) % COMMENTS.length],
      createdAt: new Date(+createdAt + (i + 1) * 20 * 60e3),
    }));
    await d.collection("posts").insertOne({
      _id, seed: "routine", authorId: String(author._id), kind: photo ? "image" : "text", text, moment,
      ...(photo ? { photo: u(photo) } : {}), neighborhood: author.neighborhood ?? "", city, likes, commentCount: comments.length, createdAt,
    });
    if (comments.length) await d.collection("comments").insertMany(comments);
  }

  // every post's commentCount matches its comments
  const counts = await d.collection("comments").aggregate([{ $group: { _id: "$postId", n: { $sum: 1 } } }]).toArray();
  const byPost = new Map(counts.map((x) => [String(x._id), x.n as number]));
  for (const p of await d.collection("posts").find({}, { projection: { _id: 1 } }).toArray())
    await d.collection("posts").updateOne({ _id: p._id }, { $set: { commentCount: byPost.get(String(p._id)) ?? 0 } });

  console.log(`seeded ${POSTS.length} routine posts in ${city} across ${people.length} people`);
  await c.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
