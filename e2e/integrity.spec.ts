import { test, expect, type APIRequestContext, type PlaywrightWorkerArgs } from "@playwright/test";
import { ObjectId } from "mongodb";
import { db } from "./helpers";

// Rules that only break under real requests: races, and who can reach a private account's plans.

async function signIn(playwright: PlaywrightWorkerArgs["playwright"], baseURL: string, userId: string): Promise<APIRequestContext> {
  const ctx = await playwright.request.newContext({ baseURL });
  await ctx.get(`/api/dev/login?u=${userId}&to=/api/me/profile`);
  return ctx;
}
const person = (over: Record<string, unknown> = {}) => ({
  _id: new ObjectId(), name: "Test Person", username: `t-${new ObjectId()}`, phone: `+test-${new ObjectId()}`, city: "Hyderabad", neighborhood: "Gachibowli",
  location: { type: "Point", coordinates: [78.3489, 17.4401] }, privacy: "public", dob: new Date("1995-01-01"), interests: ["cafe"], profileComplete: 100, createdAt: new Date(), ...over,
});

test("many requests at once open one chat", async ({ playwright, baseURL }) => {
  const [a, b] = [person(), person()];
  await db((d) => d.collection("users").insertMany([a, b]));
  const me = await signIn(playwright, baseURL!, String(a._id));
  const all = await Promise.all(Array.from({ length: 12 }, () => me.post("/api/chat/start", { data: { targetId: String(b._id), kind: "friends" } })));
  expect(all.every((r) => r.ok())).toBe(true);
  const ids = new Set(await Promise.all(all.map(async (r) => (await r.json()).convoId)));
  expect(ids.size).toBe(1);
  expect(await db((d) => d.collection("convos").countDocuments({ members: [String(a._id), String(b._id)].sort() }))).toBe(1);
});

test("a private account's plan reaches followers and its group, not strangers", async ({ playwright, baseURL }) => {
  const [host, stranger, follower, member] = [person({ privacy: "private" }), person(), person(), person()];
  const group = { _id: new ObjectId(), slug: `t-${new ObjectId()}`, name: "Test group", category: "cafe", city: "Hyderabad", members: [host, member].map((u) => ({ userId: String(u._id), role: "member" })) };
  const plan = (over: Record<string, unknown>) => ({
    _id: new ObjectId(), title: "Zzquiet chai", category: "cafe", organizerId: String(host._id), city: "Hyderabad", neighborhood: "Gachibowli", location: host.location,
    startAt: new Date(Date.now() + 36e5), durationMins: 60, capacity: 8, rsvps: [], status: "active", access: "public", audience: { who: "everyone", kinds: [], fields: [] }, createdAt: new Date(), ...over,
  });
  const [solo, grouped] = [plan({}), plan({ groupId: group._id })];
  await db(async (d) => {
    await d.collection("users").insertMany([host, stranger, follower, member]);
    await d.collection("groups").insertOne(group);
    await d.collection("activities").insertMany([solo, grouped]);
    await d.collection("follows").insertOne({ _id: `${follower._id}:${host._id}` as never, from: String(follower._id), to: String(host._id), status: "accepted", createdAt: new Date() });
  });
  const sees = async (who: typeof host) => {
    const c = await signIn(playwright, baseURL!, String(who._id));
    const list = JSON.stringify(await (await c.get("/api/meet/plans?radius=10")).json());
    const search = await (await c.get("/api/meet/search?q=Zzquiet")).text();
    const open = async (p: typeof solo) => (await c.get(`/api/meet/plans/${p._id}`)).ok();
    const out = { solo: await open(solo), grouped: await open(grouped) };
    for (const [k, p] of [["solo", solo], ["grouped", grouped]] as const) {
      expect(list.includes(String(p._id)), `list ${k}`).toBe(out[k]);
      expect(search.includes(String(p._id)), `search ${k}`).toBe(out[k]);
    }
    return out;
  };
  expect(await sees(stranger)).toEqual({ solo: false, grouped: false });
  expect(await sees(follower)).toEqual({ solo: true, grouped: true });
  expect(await sees(member)).toEqual({ solo: false, grouped: true });
  expect(await sees(host)).toEqual({ solo: true, grouped: true });
  const anon = await playwright.request.newContext({ baseURL });
  expect((await anon.get(`/p/${solo._id}`)).status()).toBe(404);
});

test("tapping an ad many times at once bills once", async ({ playwright, baseURL }) => {
  const u = person();
  const biz = { _id: new ObjectId(), name: "Test Cafe", status: "active", walletBalanceCents: 10_000 };
  const ad = { _id: new ObjectId(), businessId: String(biz._id), status: "active", rateCents: 500, budgetCents: 100_000, spentCents: 0, clicks: 0 };
  await db(async (d) => {
    await d.collection("users").insertOne(u);
    await d.collection("businesses").insertOne(biz);
    await d.collection("ads").insertOne(ad);
  });
  const me = await signIn(playwright, baseURL!, String(u._id));
  const all = await Promise.all(Array.from({ length: 12 }, () => me.post(`/api/ads/${ad._id}/click`)));
  expect(all.every((r) => r.ok())).toBe(true);
  await db(async (d) => {
    expect((await d.collection("businesses").findOne({ _id: biz._id }))!.walletBalanceCents).toBe(9_500);
    expect((await d.collection("ads").findOne({ _id: ad._id }))!.clicks).toBe(1);
    expect(await d.collection("walletTransactions").countDocuments({ adId: String(ad._id) })).toBe(1);
  });
});

test("the server names your city, and refuses a spot that was typed in", async ({ playwright, baseURL }) => {
  const u = person();
  await db((d) => d.collection("users").insertOne(u));
  const me = await signIn(playwright, baseURL!, String(u._id));
  const save = (data: object) => me.post("/api/me/location", { data });
  expect(await (await save({ lng: 78.3489456, lat: 17.4401123, accuracy: 15, city: "Mumbai", neighborhood: "Bandra" })).json()).toMatchObject({ city: "Hyderabad" });
  expect((await save({ lng: 77.5946, lat: 12.9716, accuracy: 15 })).status()).toBe(403);
  expect((await me.get("/api/meet/feed")).status()).toBe(428);
});
