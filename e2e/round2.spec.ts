import { test, expect, type APIRequestContext, type PlaywrightWorkerArgs } from "@playwright/test";
import { ObjectId } from "mongodb";
import { db } from "./helpers";

// Round 2: cancelling a plan, deleting a post, deleting an account, and chats longer than the old caps.

async function signIn(playwright: PlaywrightWorkerArgs["playwright"], baseURL: string, userId: string): Promise<APIRequestContext> {
  const ctx = await playwright.request.newContext({ baseURL });
  await ctx.get(`/api/dev/login?u=${userId}&to=/api/me/profile`);
  return ctx;
}
const person = (over: Record<string, unknown> = {}) => ({
  _id: new ObjectId(), name: "Test Person", username: `t-${new ObjectId()}`, phone: `+test-${new ObjectId()}`, city: "Hyderabad", neighborhood: "Gachibowli",
  location: { type: "Point", coordinates: [78.3489, 17.4401] }, privacy: "public", dob: new Date("1995-01-01"), interests: ["cafe"], profileComplete: 100, createdAt: new Date(), ...over,
});
const plan = (host: { _id: ObjectId; location: unknown }, going: { _id: ObjectId }[], over: Record<string, unknown> = {}) => ({
  _id: new ObjectId(), title: "Zzround2 chai", category: "cafe", organizerId: String(host._id), city: "Hyderabad", neighborhood: "Gachibowli", location: host.location,
  startAt: new Date(Date.now() + 36e5), durationMins: 60, capacity: 8, status: "active", access: "public", audience: { who: "everyone", kinds: [], fields: [] }, createdAt: new Date(),
  rsvps: [host, ...going].map((u) => ({ userId: String(u._id), status: "in", at: new Date() })), ...over,
});

test("a cancelled plan disappears everywhere, but its chat stays readable", async ({ playwright, baseURL }) => {
  const [host, guest, other] = [person(), person(), person()];
  const p = plan(host, [guest]);
  await db(async (d) => {
    await d.collection("users").insertMany([host, guest, other]);
    await d.collection("activities").insertOne(p);
    await d.collection("planMessages").insertOne({ planId: String(p._id), fromId: String(guest._id), text: "see you there", createdAt: new Date() });
  });
  const [h, g, o] = await Promise.all([host, guest, other].map((u) => signIn(playwright, baseURL!, String(u._id))));
  expect((await g.get(`/api/meet/plans/${p._id}`)).status()).toBe(200);
  expect((await g.post(`/api/meet/plans/${p._id}`, { data: { action: "cancel" } })).status()).toBe(403); // only the host
  expect((await h.post(`/api/meet/plans/${p._id}`, { data: { action: "cancel" } })).ok()).toBe(true);
  expect((await h.post(`/api/meet/plans/${p._id}`, { data: { action: "cancel" } })).ok()).toBe(true); // twice is fine
  for (const c of [g, h, o]) {
    const r = await c.get(`/api/meet/plans/${p._id}`);
    expect(r.status()).toBe(410);
    expect((await r.json()).error).toBe("This plan was cancelled");
    expect(JSON.stringify(await (await c.get("/api/meet/plans?radius=10")).json()).includes(String(p._id))).toBe(false);
    expect(JSON.stringify(await (await c.get("/api/meet/search?q=Zzround2")).json()).includes(String(p._id))).toBe(false);
  }
  expect((await o.post(`/api/meet/plans/${p._id}`, { data: {} })).status()).toBe(410); // joining
  const chat = await g.get(`/api/meet/plans/${p._id}/chat`);
  expect(chat.status()).toBe(200);
  expect(JSON.stringify(await chat.json())).toContain("see you there");
  expect((await g.post(`/api/meet/plans/${p._id}/chat`, { data: { text: "hello?" } })).status()).toBe(410);
  expect(await db((d) => d.collection("notifications").countDocuments({ userId: guest._id, kind: "plan-cancelled" }))).toBe(1);
  expect((await (await playwright.request.newContext({ baseURL })).get(`/p/${p._id}`)).status()).toBe(404);
});

test("leaving a plan after it has ended is refused", async ({ playwright, baseURL }) => {
  const [host, guest] = [person(), person()];
  const p = plan(host, [guest], { startAt: new Date(Date.now() - 3 * 36e5), durationMins: 60 });
  await db(async (d) => {
    await d.collection("users").insertMany([host, guest]);
    await d.collection("activities").insertOne(p);
  });
  const g = await signIn(playwright, baseURL!, String(guest._id));
  expect((await g.post(`/api/meet/plans/${p._id}`, { data: { action: "out" } })).status()).toBe(409);
  expect((await g.post(`/api/meet/plans/${p._id}`, { data: { action: "cancel" } })).status()).toBe(403);
});

test("deleting a post takes its comments and notifications; only the author can", async ({ playwright, baseURL }) => {
  const [author, reader] = [person(), person()];
  const post = { _id: new ObjectId(), authorId: String(author._id), kind: "text", text: "zzround2 post", city: "Hyderabad", likes: [String(reader._id)], commentCount: 1, createdAt: new Date() };
  await db(async (d) => {
    await d.collection("users").insertMany([author, reader]);
    await d.collection("posts").insertOne(post);
    await d.collection("comments").insertOne({ postId: String(post._id), authorId: String(reader._id), text: "nice", createdAt: new Date() });
    await d.collection("notifications").insertOne({ userId: author._id, kind: "comment", text: "x", href: `/meet?post=${post._id}&c=1`, read: false, createdAt: new Date() });
  });
  const [a, r] = await Promise.all([author, reader].map((u) => signIn(playwright, baseURL!, String(u._id))));
  const one = await r.get(`/api/meet/posts/${post._id}`);
  expect(one.status()).toBe(200);
  expect((await one.json()).post).toMatchObject({ id: String(post._id), text: "zzround2 post", likedByMe: true, commentCount: 1 });
  expect((await r.delete(`/api/meet/posts/${post._id}`)).status()).toBe(403);
  // the reader can take down their own comment; the count follows
  const cid = String((await db((d) => d.collection("comments").findOne({ postId: String(post._id) })))!._id);
  const gone = await r.delete(`/api/meet/posts/${post._id}/comments?commentId=${cid}`);
  expect(await gone.json()).toEqual({ ok: true, comments: 0 });
  expect((await a.delete(`/api/meet/posts/${post._id}`)).ok()).toBe(true);
  expect((await r.get(`/api/meet/posts/${post._id}`)).status()).toBe(404);
  await db(async (d) => {
    expect(await d.collection("posts").countDocuments({ _id: post._id })).toBe(0);
    expect(await d.collection("notifications").countDocuments({ href: { $regex: String(post._id) } })).toBe(0);
  });
});

test("comments past 100 and messages past 300 show the newest", async ({ playwright, baseURL }) => {
  const [a, b] = [person(), person()];
  const post = { _id: new ObjectId(), authorId: String(a._id), kind: "text", text: "zzround2 busy", city: "Hyderabad", likes: [], commentCount: 130, createdAt: new Date() };
  const convo = { _id: new ObjectId(), members: [String(a._id), String(b._id)].sort(), kind: "friends", createdAt: new Date(), lastMessageAt: new Date(), lastText: "", request: { from: String(a._id), status: "accepted" } };
  const t0 = Date.now() - 1e7;
  await db(async (d) => {
    await d.collection("users").insertMany([a, b]);
    await d.collection("posts").insertOne(post);
    await d.collection("comments").insertMany(Array.from({ length: 130 }, (_, i) => ({ postId: String(post._id), authorId: String(b._id), text: `c${i}`, createdAt: new Date(t0 + i * 1000) })));
    await d.collection("convos").insertOne(convo);
    await d.collection("messages").insertMany(Array.from({ length: 320 }, (_, i) => ({ convoId: String(convo._id), fromId: String(i % 2 ? a._id : b._id), text: `m${i}`, createdAt: new Date(t0 + i * 1000) })));
  });
  const c = await signIn(playwright, baseURL!, String(a._id));
  const comments = (await (await c.get(`/api/meet/posts/${post._id}/comments`)).json()).comments as { text: string }[];
  expect(comments).toHaveLength(100);
  expect([comments[0].text, comments[99].text]).toEqual(["c30", "c129"]); // newest 100, oldest first
  const messages = (await (await c.get(`/api/chat/${convo._id}`)).json()).messages as { text: string }[];
  expect(messages).toHaveLength(300);
  expect([messages[0].text, messages[299].text]).toEqual(["m20", "m319"]);
});

test("deleting an account leaves nothing of the person behind", async ({ playwright, baseURL }) => {
  const [gone, friend, stranger] = [person(), person(), person()];
  const id = String(gone._id);
  const post = { _id: new ObjectId(), authorId: id, kind: "text", text: "bye", city: "Hyderabad", likes: [String(friend._id)], commentCount: 1, createdAt: new Date() };
  const theirs = { _id: new ObjectId(), authorId: String(friend._id), kind: "poll", poll: { options: ["a", "b"], votes: { [id]: 1 } }, city: "Hyderabad", likes: [id], commentCount: 1, createdAt: new Date() };
  const hosted = plan(gone, [friend]);
  const joined = plan(friend, [gone], { title: "Zzround2 joined" });
  const group = { _id: new ObjectId(), slug: `t-${new ObjectId()}`, name: "Round2 group", category: "cafe", city: "Hyderabad", members: [{ userId: id, role: "admin", joinedAt: new Date(1) }, { userId: String(friend._id), role: "member", joinedAt: new Date(2) }] };
  const convo = { _id: new ObjectId(), members: [id, String(friend._id)].sort(), kind: "friends", createdAt: new Date(), lastMessageAt: new Date(), lastText: "hi", lastFrom: id };
  const silent = { _id: new ObjectId(), members: [id, String(stranger._id)].sort(), kind: "friends", createdAt: new Date(), lastMessageAt: new Date(), lastText: "hi", lastFrom: id };
  await db(async (d) => {
    await d.collection("users").insertMany([{ ...gone, blockedIds: [String(stranger._id)], passedIds: [friend._id] }, { ...friend, blockedIds: [id], closedIds: [id] }, stranger]);
    await d.collection("posts").insertMany([post, theirs]);
    await d.collection("comments").insertMany([{ postId: String(post._id), authorId: String(friend._id), text: "ok", createdAt: new Date() }, { postId: String(theirs._id), authorId: id, text: "mine", createdAt: new Date() }]);
    await d.collection("activities").insertMany([hosted, joined]);
    await d.collection("groups").insertOne(group);
    await d.collection("convos").insertMany([convo, silent]);
    await d.collection("messages").insertMany([
      { convoId: String(convo._id), fromId: id, text: "hi", createdAt: new Date() },
      { convoId: String(convo._id), fromId: String(friend._id), text: "hello", createdAt: new Date() },
      { convoId: String(silent._id), fromId: id, text: "anyone?", createdAt: new Date() },
    ]);
    await d.collection("friendships").insertOne({ members: [id, String(friend._id)].sort(), requesterId: id, status: "accepted", createdAt: new Date() });
    await d.collection("follows").insertOne({ _id: `${id}:${friend._id}` as never, from: id, to: String(friend._id), status: "accepted", createdAt: new Date() });
    await d.collection("datingLikes").insertMany([{ fromId: id, toId: String(friend._id), createdAt: new Date() }, { fromId: String(stranger._id), toId: id, createdAt: new Date() }]);
    await d.collection("datingMatches").insertOne({ pair: [id, String(friend._id)].sort(), createdAt: new Date() });
    await d.collection("notifications").insertMany([{ userId: friend._id, actorId: gone._id, kind: "x", text: "n", read: false, createdAt: new Date() }, { userId: gone._id, kind: "x", text: "n", read: false, createdAt: new Date() }]);
    await d.collection("planMessages").insertOne({ planId: String(joined._id), fromId: id, text: "on my way", createdAt: new Date() });
    await d.collection("tableSignups").insertOne({ _id: `r:${id}` as never, round: "r", city: "Hyderabad", userId: id, answer: "a", pref: "any", createdAt: new Date() });
    await d.collection("reports").insertOne({ fromId: String(friend._id), targetId: id, reason: "spam", status: "open", createdAt: new Date() });
    await d.collection("photos").insertOne({ userId: id, kind: "profile", createdAt: new Date() });
  });
  const me = await signIn(playwright, baseURL!, id);
  expect((await me.delete("/api/me", { data: { confirm: "nope" } })).status()).toBe(400);
  expect((await me.delete("/api/me", { data: { confirm: "DELETE" } })).ok()).toBe(true);
  expect((await me.delete("/api/me", { data: { confirm: "DELETE" } })).status()).toBe(401); // the session is gone
  await db(async (d) => {
    // nothing but the report about them mentions their id anywhere
    for (const c of await d.listCollections().toArray()) {
      if (c.name === "reports" || c.name === "rateLimits") continue;
      for (const doc of await d.collection(c.name).find({}).toArray()) expect(JSON.stringify(doc).includes(id), `${c.name} ${JSON.stringify(doc).slice(0, 120)}`).toBe(false);
    }
    const [report] = await d.collection("reports").find({ targetId: id }).toArray();
    expect(report).toMatchObject({ reason: "spam" });
    expect((await d.collection("activities").findOne({ _id: hosted._id }))!.status).toBe("cancelled");
    expect(await d.collection("notifications").countDocuments({ userId: friend._id, kind: "plan-cancelled" })).toBe(1);
    const g = (await d.collection("groups").findOne({ _id: group._id }))!;
    expect(g.members).toMatchObject([{ userId: String(friend._id), role: "admin" }]);
    expect((await d.collection("posts").findOne({ _id: theirs._id }))!.commentCount).toBe(0);
    expect(await d.collection("convos").countDocuments({ _id: silent._id })).toBe(0); // nobody wrote back
    expect((await d.collection("convos").findOne({ _id: convo._id }))).toMatchObject({ closed: true, deleted: true });
  });
  // the friend still opens the thread, and sees who it was with as a deleted account
  const f = await signIn(playwright, baseURL!, String(friend._id));
  const thread = await (await f.get(`/api/chat/${convo._id}`)).json();
  expect(thread).toMatchObject({ closed: true, other: { name: "Deleted account", deleted: true } });
  expect(thread.messages).toHaveLength(2);
});

test("a plan whose host id is an ObjectId (as seeded) can be cancelled; a founder credit tapped twice counts once", async ({ playwright, baseURL }) => {
  const [host, founder] = [person(), person({ roles: ["founder"] })];
  const p = plan(host, [], { organizerId: host._id });
  const biz = { _id: new ObjectId(), name: "Zzround2 biz", status: "approved", walletBalanceCents: 0, city: "Hyderabad", createdAt: new Date() };
  await db(async (d) => {
    await d.collection("users").insertMany([host, founder]);
    await d.collection("activities").insertOne(p);
    await d.collection("businesses").insertOne(biz);
  });
  const [h, f] = await Promise.all([host, founder].map((u) => signIn(playwright, baseURL!, String(u._id))));
  expect((await h.post(`/api/meet/plans/${p._id}`, { data: { action: "cancel" } })).ok()).toBe(true);
  expect((await db((d) => d.collection("activities").findOne({ _id: p._id })))!.status).toBe("cancelled");
  const credit = () => f.post("/api/founder/businesses", { data: { id: String(biz._id), action: "credit", rupees: 250 } });
  expect((await credit()).ok()).toBe(true);
  expect((await credit()).status()).toBe(409);
  expect((await db((d) => d.collection("businesses").findOne({ _id: biz._id })))!.walletBalanceCents).toBe(25000);
  expect(await db((d) => d.collection("walletTransactions").countDocuments({ businessId: biz._id }))).toBe(1);
  await db(async (d) => {
    await d.collection("walletTransactions").deleteMany({ businessId: biz._id });
    await d.collection("businesses").deleteOne({ _id: biz._id });
  });
});
