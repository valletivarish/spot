import { test, expect } from "@playwright/test";
import { ObjectId, type Document, type WithId } from "mongodb";
import { as, db, TARUN, PRIYA, TARUN_PRIYA_CHAT } from "./helpers";

const CHAT = `/chat/${TARUN_PRIYA_CHAT}`;
let started: Date;
let convoBefore: WithId<Document> | null;

test.beforeAll(async () => {
  started = new Date();
  convoBefore = await db((d) => d.collection("convos").findOne({ _id: new ObjectId(TARUN_PRIYA_CHAT) }));
});
test.afterAll(async () => {
  await db(async (d) => {
    await d.collection("messages").deleteMany({ convoId: TARUN_PRIYA_CHAT, createdAt: { $gte: started } });
    if (convoBefore) await d.collection("convos").replaceOne({ _id: convoBefore._id }, convoBefore);
  });
});

test("plan a date: invite, accept, both see it, Matches lists it", async ({ browser }) => {
  const tarun = await as(browser, TARUN, CHAT);
  await tarun.getByRole("button", { name: "Plan a date" }).click();
  const sheet = tarun.getByRole("dialog", { name: /Plan a date/ });
  await sheet.locator("button[aria-pressed]:has(img)").first().click(); // first Spot venue
  await sheet.getByRole("button", { name: "Tomorrow" }).click();
  await sheet.getByRole("button", { name: /6:30/ }).click();
  await sheet.getByRole("button", { name: "Send invite" }).click();
  await expect(tarun.getByText(/Waiting for Priya to answer/)).toBeVisible();

  const priya = await as(browser, PRIYA, CHAT);
  await expect(priya.getByText(/Tarun asked you out/)).toBeVisible();
  await priya.getByRole("button", { name: "I'm in" }).click();
  await expect(priya.getByText("It's a date")).toBeVisible();
  await expect(priya.getByText("Your turn to reply")).toBeHidden();

  // the sender's open chat picks the answer up on its next poll
  await expect(tarun.getByText("It's a date")).toBeVisible({ timeout: 8000 });
  await expect(tarun.getByRole("link", { name: /Tell a friend/ })).toHaveAttribute("href", /wa\.me/);

  await tarun.goto("/dating/matches", { waitUntil: "networkidle" });
  await expect(tarun.getByRole("heading", { name: "Your dates" })).toBeVisible();
});

test("a new invite replaces one still waiting; only the invitee can answer", async ({ browser }) => {
  const tarun = await as(browser, TARUN, CHAT);
  for (const time of [/4:30/, /8:00/]) {
    await tarun.getByRole("button", { name: "Plan a date" }).click();
    const sheet = tarun.getByRole("dialog", { name: /Plan a date/ });
    await sheet.locator("button[aria-pressed]:has(img)").first().click();
    await sheet.getByRole("button", { name: "Tomorrow" }).click();
    await sheet.getByRole("button", { name: time }).click();
    await sheet.getByRole("button", { name: "Send invite" }).click();
    await expect(sheet).toBeHidden();
  }
  await expect(tarun.getByText("Plans changed")).toHaveCount(1);
  await expect(tarun.getByText(/Waiting for Priya/)).toHaveCount(1);

  const pending = await db((d) => d.collection("messages").findOne({ convoId: TARUN_PRIYA_CHAT, "date.status": "pending" }));
  const own = await tarun.request.patch(`/api/chat/${TARUN_PRIYA_CHAT}/date`, { data: { messageId: String(pending!._id), action: "accept" } });
  expect(own.status()).toBe(409);
  const past = await tarun.request.post(`/api/chat/${TARUN_PRIYA_CHAT}/date`, { data: { place: { name: "Somewhere" }, at: "2001-01-01T10:00:00Z" } });
  expect(past.status()).toBe(400);
});
