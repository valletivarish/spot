import { test, expect } from "@playwright/test";
import { ObjectId } from "mongodb";
import { as, db, TARUN } from "./helpers";

// only the top card has the "View profile" button; its photo's alt is the person's name
const cardName = (page: import("@playwright/test").Page) =>
  page.locator('div:has(> button[aria-label="View profile"]) > img').first().getAttribute("alt", { timeout: 15_000 });

test("like moves to the next person", async ({ browser }) => {
  const p = await as(browser, TARUN, "/dating");
  const first = await cardName(p);
  expect(first).toBeTruthy();
  await p.getByRole("button", { name: "Like", exact: true }).click();
  await expect.poll(() => cardName(p)).not.toBe(first);
});

test("pass, then rewind brings the same person back", async ({ browser }) => {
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
    await d.collection("datingLikes").updateOne({ fromId: String(her!._id), toId: TARUN }, { $set: { kind: "like", createdAt: new Date() } }, { upsert: true });
  });
  const p = await as(browser, TARUN, "/dating/matches");
  await expect(p.getByRole("heading", { name: "Liked you" })).toBeVisible();
  await p.getByRole("button", { name: /^Like back / }).first().click();
  // the match moment comes first, then the chat
  await expect(p.getByRole("dialog", { name: /^It's a match with / })).toBeVisible();
  await p.getByRole("button", { name: "Send a message" }).click();
  await p.waitForURL(/\/chat\//);
  await expect(p.getByText(/You liked each other/)).toBeVisible();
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
