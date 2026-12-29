import { ObjectId } from "mongodb";
import { snapshot, restore } from "./db-snapshot";
import { db, TARUN_PRIYA_CHAT } from "./helpers";

export default async function globalSetup() {
  await snapshot();
  await db(async (d) => {
    const id = async (phone: string) => String((await d.collection("users").findOne({ phone }))?._id ?? "");
    const [tarun, priya] = [await id("9000000001"), await id("9001000001")];
    if (!tarun || !priya) throw new Error("Demo people are missing. Run pnpm seed first.");
    process.env.E2E_TARUN = tarun;
    process.env.E2E_PRIYA = priya;
    const pair = [tarun, priya].sort();
    const at = new Date(Date.now() - 864e5);
    await d.collection("convos").deleteMany({ members: pair, kind: "dating" });
    await d.collection("convos").insertOne({ _id: new ObjectId(TARUN_PRIYA_CHAT), members: pair, kind: "dating", createdAt: at, lastMessageAt: at, lastText: "Hey", lastFrom: priya });
    await d.collection("messages").insertMany([priya, tarun].map((fromId, i) => ({ convoId: TARUN_PRIYA_CHAT, fromId, text: "Hey", createdAt: new Date(+at + i * 1000) })));
    await d.collection("datingMatches").deleteMany({ pair });
    await d.collection("datingMatches").insertOne({ pair, createdAt: at });
    for (const [fromId, toId] of [[tarun, priya], [priya, tarun]]) await d.collection("datingLikes").updateOne({ fromId, toId }, { $set: { kind: "like", createdAt: at } }, { upsert: true });
    // enough posts for a second page of the feed, and one friend with a story from today
    const friend = (await d.collection("friendships").findOne({ members: tarun, status: "accepted" }))!.members.find((m: string) => m !== tarun);
    const post = (i: number, over = {}) => ({ authorId: priya, kind: "text", text: `Older post ${i}`, neighborhood: "Gachibowli", city: "Hyderabad", likes: [], commentCount: 0, scope: "nearby", createdAt: new Date(Date.now() - (5 + i) * 864e5), ...over });
    await d.collection("posts").insertMany([...Array.from({ length: 15 }, (_, i) => post(i)), post(0, { authorId: friend, text: "Chai at the lake", createdAt: new Date() })]);
  });
  return async () => restore();
}
