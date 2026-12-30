import { expect, test, type Page } from "@playwright/test";
import { ObjectId } from "mongodb";
import { as, db, PRIYA, TARUN, TARUN_PRIYA_CHAT } from "./helpers";

type Q = { question: { id: string; options: string[]; plan: { cta: string } }; myVote: number | null; answered: number; result: null | { counts: number[]; total: number; same: { id: string }[]; other: { id: string }[] } };
const get = (p: Page, path = "/api/meet/adda") => p.evaluate((u) => fetch(u).then((r) => r.json()), path) as Promise<Q>;
const send = (p: Page, method: string, url: string, body: unknown) =>
  p.evaluate(([m, u, b]) => fetch(u as string, { method: m as string, headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then(async (r) => ({ status: r.status, body: await r.json() })), [method, url, body] as const);
const user = (id: string, set: Record<string, unknown>) => db((d) => d.collection("users").updateOne({ _id: new ObjectId(id) }, { $set: set }));

test("today's question: answers stay hidden until you answer, once, then you see both sides", async ({ browser }) => {
  await user(TARUN, { cinema: "telugu" });
  const page = await as(browser, TARUN, "/meet");
  const before = await get(page);
  expect(before.result).toBeNull();
  expect(before.answered).toBeGreaterThan(5);
  const card = page.getByRole("region", { name: "Today's question" });
  await card.getByRole("button", { name: before.question.options[1], exact: true }).click();
  await expect(card.getByRole("listitem", { name: /your answer/ })).toHaveCount(1);
  // what to do next is right there: people to meet and a plan to make
  await expect(card.getByRole("link", { name: before.question.plan.cta })).toBeVisible();
  const after = await get(page);
  expect(after.myVote).toBe(1);
  expect(after.result!.same.length + after.result!.other.length).toBeGreaterThan(3);
  // the first answer stands
  await send(page, "POST", "/api/meet/adda", { q: before.question.id, option: 2 });
  expect((await get(page)).myVote).toBe(1);
  await card.getByRole("link", { name: "See everyone who answered" }).click();
  await expect(page.getByRole("heading", { name: "Adda", exact: true })).toBeVisible();
  await expect(page.getByText("They'd argue with you")).toBeVisible();
  await expect(page.getByRole("link", { name: /Film talk/ })).toBeVisible();
});

test("private and blocked people don't turn up in the answers, and odd answers are refused", async ({ browser }) => {
  const page = await as(browser, PRIYA, "/meet");
  const q = await get(page);
  expect((await send(page, "POST", "/api/meet/adda", { q: "1", option: 0 })).status).toBe(409);
  for (const option of [-1, 4, 1.5, "0", null]) expect((await send(page, "POST", "/api/meet/adda", { q: q.question.id, option })).status).toBe(400);
  const shown = (await send(page, "POST", "/api/meet/adda", { q: q.question.id, option: 0 })).body as Q;
  const people = [...shown.result!.same, ...shown.result!.other].map((p) => p.id);
  expect(people).not.toContain(PRIYA);
  const known = await db(async (d) => {
    const f = await d.collection("friendships").find({ members: PRIYA, status: "accepted" }).toArray();
    const w = await d.collection("follows").find({ from: PRIYA, status: "accepted" }).toArray();
    return new Set([...f.flatMap((x) => x.members as string[]), ...w.map((x) => String(x.to))]);
  });
  const privates = await db((d) => d.collection("users").distinct("_id", { privacy: "private" }));
  expect(people.filter((p) => privates.map(String).includes(p) && !known.has(p))).toEqual([]);
  const [gone] = people;
  await user(gone, { blockedIds: [PRIYA] });
  const now = await get(page);
  expect([...now.result!.same, ...now.result!.other].map((p) => p.id)).not.toContain(gone);
  await user(gone, { blockedIds: [] });
});

test("a film review with spoilers is covered for others, and leads to going together", async ({ browser }) => {
  await user(PRIYA, { privacy: "public" });
  const page = await as(browser, PRIYA, "/meet/adda");
  await page.getByRole("button", { name: "Say something" }).click();
  await page.getByLabel("Which film or show?").fill("Test Film Nights");
  await page.getByRole("button", { name: "Worth it" }).click();
  await page.getByRole("textbox", { name: "What you think" }).fill("The dog was the hero all along");
  await page.getByRole("switch", { name: /spoilers/ }).click();
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByText("The dog was the hero all along")).toBeVisible(); // your own is never covered

  const other = await as(browser, TARUN, "/meet/adda");
  const post = other.getByRole("article").filter({ hasText: "Test Film Nights" });
  await expect(post.getByText("Spoilers inside")).toBeVisible();
  await expect(other.getByText("The dog was the hero all along")).toHaveCount(0);
  await post.getByRole("button", { name: /Spoilers inside/ }).click();
  await expect(post.getByText("The dog was the hero all along")).toBeVisible();
  await other.getByRole("radio", { name: "Apps" }).click();
  await expect(post).toHaveCount(0);
  await other.getByRole("radio", { name: "Films" }).click();
  await post.getByRole("link", { name: "Go together" }).click();
  await expect(other.getByPlaceholder("Sunday box cricket")).toHaveValue("Watch Test Film Nights together");
  // looking at Adda doesn't change what Home shows
  expect((await send(page, "POST", "/api/meet/feed", { text: "x", talk: { kind: "film", about: "" } })).status).toBe(400);
});

test("films you'd watch again show on your profile and give a match something to say", async ({ browser }) => {
  await user(TARUN, { films: [], cinema: "telugu" });
  await user(PRIYA, { films: ["Mayabazar"] });
  const page = await as(browser, TARUN, "/meet");
  // the page may load its data twice; the second, slower copy must not undo a tap
  let n = 0;
  await page.route("**/api/meet/adda", async (r) => {
    if (r.request().method() !== "GET" || ++n === 1) return r.continue();
    const stale = await r.fetch();
    await new Promise((ok) => setTimeout(ok, 1500));
    await r.fulfill({ response: stale }).catch(() => {});
  });
  await page.goto("/meet/adda/films");
  await page.getByRole("button", { name: /^Mayabazar/ }).click();
  await page.getByLabel(/Any film, any language/).fill("Our College Short Film");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("list", { name: "Your films" }).getByRole("listitem")).toHaveCount(2);
  await expect.poll(() => db(async (d) => (await d.collection("users").findOne({ _id: new ObjectId(TARUN) }))?.films)).toEqual(["Mayabazar", "Our College Short Film"]);
  await page.waitForTimeout(1600);
  await expect(page.getByRole("list", { name: "Your films" }).getByRole("listitem")).toHaveCount(2);
  await page.unroute("**/api/meet/adda");
  await page.reload();
  await expect(page.getByRole("list", { name: "Your films" }).getByRole("listitem")).toHaveCount(2);
  await page.goto(`/meet/people/${PRIYA}`);
  await expect(page.getByText("You too")).toBeVisible();

  await db((d) => d.collection("messages").deleteMany({ convoId: TARUN_PRIYA_CHAT }));
  await page.goto(`/chat/${TARUN_PRIYA_CHAT}`);
  const lines = page.getByRole("group", { name: "Something to say first" });
  await expect(lines.getByRole("button")).toHaveCount(3);
  await lines.getByRole("button", { name: /Mayabazar/ }).click();
  await expect(page.getByRole("textbox")).toHaveValue(/Mayabazar/);
});
