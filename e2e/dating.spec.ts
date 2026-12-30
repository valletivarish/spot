import { test, expect } from "@playwright/test";
import { ObjectId } from "mongodb";
import { as, db, PRIYA, TARUN, TARUN_PRIYA_CHAT } from "./helpers";

/** A new day for Tarun: nobody passed, five fresh people. */
const newDay = () => db((d) => d.collection("users").updateOne({ _id: new ObjectId(TARUN) }, { $unset: { datingToday: "", passedIds: "" } }));

// only the top card has the "View profile" button; its photo's alt is the person's name
const cardName = (page: import("@playwright/test").Page) =>
  page.locator('div:has(> button[aria-label="View profile"]) > img').first().getAttribute("alt", { timeout: 15_000 });

test("saying yes to an evening moves to the next person, and sends that evening", async ({ browser }) => {
  await newDay();
  const p = await as(browser, TARUN, "/dating");
  const first = await cardName(p);
  expect(first).toBeTruthy();
  const deck = await p.evaluate(() => fetch("/api/dating/discover").then((r) => r.json()));
  await p.getByRole("button", { name: "Another idea" }).click();
  await expect(p.locator("[data-top-card]").getByText(deck.cards[0].evenings[1].title)).toBeVisible();
  await p.getByRole("button", { name: "I'd go", exact: true }).click();
  await expect.poll(() => cardName(p)).not.toBe(first);
  await expect.poll(() => db(async (d) => (await d.collection("datingLikes").findOne({ fromId: TARUN, toId: deck.cards[0].id }))?.evening)).toBe(deck.cards[0].evenings[1].id);
});

test("pass, then rewind brings the same person back", async ({ browser }) => {
  await newDay();
  const p = await as(browser, TARUN, "/dating");
  const first = await cardName(p);
  await p.getByRole("button", { name: "Pass" }).last().click();
  await expect.poll(() => cardName(p)).not.toBe(first);
  await p.getByRole("button", { name: "Rewind" }).click();
  await expect.poll(() => cardName(p)).toBe(first);
});

test("liking back someone who liked you opens your new chat", async ({ browser }) => {
  // set up: a woman Tarun has not acted on likes him
  await db(async (d) => {
    const me = await d.collection("users").findOne({ _id: new ObjectId(TARUN) });
    const acted = new Set([
      ...(await d.collection("datingLikes").find({ fromId: TARUN }).toArray()).map((l) => String(l.toId)),
      ...((me?.passedIds ?? []) as unknown[]).map(String),
      ...((me?.blockedIds ?? []) as unknown[]).map(String),
    ]);
    const her = (await d.collection("users").find({ gender: "female" }).toArray()).find((u) => !acted.has(String(u._id)));
    expect(her, "a woman Tarun has not acted on").toBeTruthy();
    await d.collection("datingLikes").updateOne({ fromId: String(her!._id), toId: TARUN }, { $set: { kind: "like", evening: "music", createdAt: new Date() } }, { upsert: true });
  });
  const p = await as(browser, TARUN, "/dating/matches");
  await expect(p.getByRole("heading", { name: "They'd go out with you" })).toBeVisible();
  await p.getByRole("button", { name: /^Say yes to / }).first().click();
  // the match moment comes first, then the chat
  const overlay = p.getByRole("dialog", { name: /^It's a match with / });
  await expect(overlay.getByText("You both said yes to this")).toBeVisible();
  await expect(overlay.getByText("Live music, near the back")).toBeVisible();
  await p.getByRole("button", { name: "Say hello first" }).click();
  await p.waitForURL(/\/chat\//);
  await expect(p.getByText(/You liked each other/)).toBeVisible();
  // the evening is waiting in the chat, and asking for it opens the planner with the time filled in
  await p.getByRole("button", { name: /^Ask / }).click();
  const planner = p.getByRole("dialog", { name: /^Plan a date with / });
  await expect(planner.getByRole("button", { name: /^6:30/ })).toHaveAttribute("aria-pressed", "true");
});

test("a sent message stays after reload", async ({ browser }) => {
  const p = await as(browser, TARUN, "/chat/6a242810b357cd3cfbf801b6");
  const text = `e2e ${Date.now()}`;
  await p.getByPlaceholder(/^Message /).fill(text);
  await p.getByRole("button", { name: "Send" }).click();
  await expect(p.getByText(text)).toBeVisible();
  await p.reload();
  await expect(p.getByText(text)).toBeVisible();
});

test("an ad among the people can't be liked or turned down, only skipped", async ({ browser }) => {
  await newDay();
  const p = await as(browser, TARUN, "/dating");
  // today's five never include an ad; asking for more people does
  for (let k = 0; k < 5; k++) {
    const was = await cardName(p);
    await expect(p.getByRole("button", { name: "Skip ad" })).toHaveCount(0);
    await p.getByRole("button", { name: "Pass", exact: true }).click();
    await expect(p.locator(`[data-top-card] img[alt="${was}"]`)).toHaveCount(0);
    await p.waitForTimeout(400);
  }
  // a refresh doesn't hand out five more
  await expect(p.getByRole("heading", { name: "That's your five for today" })).toBeVisible();
  await p.reload();
  await p.getByRole("button", { name: "Show me more people" }).click();
  const skip = p.getByRole("button", { name: "Skip ad" });
  for (let k = 0; k < 8 && !(await skip.isVisible()); k++) {
    const was = await cardName(p);
    await p.getByRole("button", { name: "Pass", exact: true }).click();
    await expect(p.locator(`[data-top-card] img[alt="${was}"]`)).toHaveCount(0);
    await p.waitForTimeout(400);
  }
  await expect(skip).toBeVisible();
  await expect(p.getByRole("button", { name: /^(I'd go|Pass)$/ })).toHaveCount(0);
  await skip.click();
  await expect(skip).toBeHidden();
});

test("Home has one tab for your people, with friends only inside the filters", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet");
  await p.getByRole("radio", { name: "Your people" }).click();
  await p.getByRole("button", { name: "Filter your feed" }).click();
  const only = p.getByRole("switch", { name: /Friends only/ });
  await only.click();
  await expect(only).toHaveAttribute("aria-checked", "true");
  await p.reload();
  await expect(p.getByRole("radio", { name: "Your people" })).toHaveAttribute("aria-checked", "true");
  // leave it as it was, and wait for that to be saved: the next tests read this feed
  await Promise.all([p.waitForResponse((r) => r.url().includes("/api/meet/feed?from=everyone")), p.getByRole("radio", { name: "Nearby" }).click()]);
  await expect(p.getByRole("radio", { name: "Nearby" })).toHaveAttribute("aria-checked", "true");
});

test("three questions: their answers stay hidden until yours are in, and the first answers stand", async ({ browser }) => {
  // with an age on file they count as real people, so nothing answers for them
  await db(async (d) => {
    await d.collection("users").updateMany({ _id: { $in: [new ObjectId(PRIYA), new ObjectId(TARUN)] } }, { $set: { age: 27 } });
    await d.collection("convos").updateOne({ _id: new ObjectId(TARUN_PRIYA_CHAT) }, { $unset: { three: "" } });
  });
  const answer = (p: import("@playwright/test").Page, answers: unknown) =>
    p.evaluate(([u, a]) => fetch(u as string, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers: a }) }).then(async (r) => ({ status: r.status, body: await r.json() })), [`/api/chat/${TARUN_PRIYA_CHAT}/three`, answers] as const);
  const her = await as(browser, PRIYA, `/chat/${TARUN_PRIYA_CHAT}`);
  for (const bad of [null, [0, 1], [0, 1, 2], ["0", 1, 1]]) expect((await answer(her, bad)).status).toBe(400);
  expect((await answer(her, [0, 1, 0])).body.three).toMatchObject({ mine: [0, 1, 0], theirs: null });

  const him = await as(browser, TARUN, `/chat/${TARUN_PRIYA_CHAT}`);
  const seen = await him.evaluate((u) => fetch(u).then((r) => r.json()), `/api/chat/${TARUN_PRIYA_CHAT}`);
  expect(seen.three).toMatchObject({ theyAnswered: true, theirs: null });
  const box = him.getByRole("region", { name: "Three questions" });
  for (let k = 0; k < 3; k++) await box.getByRole("button").first().click();
  await expect(him.getByText("2 out of 3 the same")).toBeVisible();
  await expect(her.getByText("2 out of 3 the same")).toBeVisible(); // hers opens at the same moment
  expect((await answer(him, [1, 1, 1])).body.three.mine).toEqual([0, 0, 0]);
  await db((d) => d.collection("users").updateMany({ _id: { $in: [new ObjectId(PRIYA), new ObjectId(TARUN)] } }, { $unset: { age: "" } }));
});
