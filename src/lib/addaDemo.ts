import { ObjectId, type Db } from "mongodb";
import { dayIST, questionFor, type Talk } from "./adda";
import { voteId, type AddaVote } from "./addaVotes";
import { FILMS } from "./films";
import { isDemoSeed } from "./photos";
import { hashString } from "./utils";

const POSTS: { talk: Talk; text: string }[] = [
  { talk: { kind: "film", about: "Jathi Ratnalu", verdict: "yes" }, text: "Third time this year. My neighbours can hear me laughing and they have started joining in." },
  { talk: { kind: "sport", about: "Gachibowli Sunday league final" }, text: "Nobody outside our lane will ever know how good that last catch was. I was there. I will be telling people for years." },
  { talk: { kind: "app", about: "A bill splitting app", verdict: "once" }, text: "Works well. Now we argue about who has to type it all in." },
  { talk: { kind: "film", about: "Pelli Choopulu", verdict: "yes", spoiler: true }, text: "I like that the food truck works out in the end. It makes me want to quit my job, a little." },
];

/** Films, answers for the next month and a few posts for demo people, so Adda can be tried alone. Real people are never touched. */
export async function fillAddaDemo(d: Db, days = 30, now = Date.now()): Promise<number> {
  const demo = (await d.collection("users").find({ roles: { $ne: "founder" } }, { projection: { avatarSeed: 1, films: 1, city: 1, neighborhood: 1 } }).sort({ _id: 1 }).toArray()).filter((u) => isDemoSeed(u.avatarSeed));
  const rows: AddaVote[] = [];
  for (const u of demo) {
    const h = hashString(String(u.avatarSeed));
    const cinema = h % 4 === 0 ? "hindi" : "telugu";
    const shelf = FILMS[cinema];
    if (!u.films) await d.collection("users").updateOne({ _id: u._id }, { $set: { cinema, films: [...new Set([0, 5, 11].map((k) => shelf[(h + k) % shelf.length].title))] } });
    for (let i = 0; i < days; i++) {
      const day = dayIST(now) + i;
      // most people answer on most days
      if (hashString(`${u.avatarSeed}${day}`) % 4 === 0) continue;
      const q = questionFor(day, cinema);
      rows.push({ _id: voteId(q.id, String(u._id)), q: q.id, userId: String(u._id), option: (hashString(`${day}${u.avatarSeed}`) >>> 7) % q.options.length, city: String(u.city ?? ""), createdAt: new Date(now - (h % 600) * 1000) });
    }
  }
  if (rows.length) await d.collection<AddaVote>("addaVotes").bulkWrite(rows.map((r) => ({ updateOne: { filter: { _id: r._id }, update: { $setOnInsert: r }, upsert: true } })));
  if (demo.length >= POSTS.length && !(await d.collection("posts").findOne({ talk: { $exists: true } })))
    await d.collection("posts").insertMany(POSTS.map((p, i) => ({ _id: new ObjectId(), authorId: String(demo[i * 3 % demo.length]._id), kind: "text", ...p, image: "", neighborhood: demo[i * 3 % demo.length].neighborhood ?? "", city: demo[i * 3 % demo.length].city ?? "", audience: { who: "everyone", kinds: [], fields: [] }, likes: [], commentCount: 0, createdAt: new Date(now - (i + 1) * 3 * 3600e3) })));
  return demo.length;
}
