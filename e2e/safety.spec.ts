import { test, expect } from "@playwright/test";
import { as, TARUN, PRIYA, TARUN_PRIYA_CHAT } from "./helpers";

test("a pasted user id is not a session, and signed-out pages go to welcome", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext();
  await ctx.addCookies([{ name: "spot_session", value: TARUN, url: baseURL! }]);
  const p = await ctx.newPage();
  expect((await p.request.get("/api/meet/feed")).status()).toBe(401);
  await p.goto("/meet");
  await expect(p).toHaveURL(/\/welcome$/);
});

test("comments on a post load from a notification link", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet");
  const feed = await (await p.request.get("/api/meet/feed")).json();
  const post = feed.feed.find((x: { commentCount: number }) => x.commentCount > 0);
  test.skip(!post, "no post with comments on the first page");
  await p.goto(`/meet?post=${post.id}&c=1`);
  const sheet = p.getByRole("dialog", { name: "Comments" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText(/No comments yet/)).toHaveCount(0);
});

test("blocking ends the chat for both people", async ({ browser }) => {
  const t = await as(browser, TARUN, `/chat/${TARUN_PRIYA_CHAT}`);
  expect((await t.request.post("/api/safety/block", { data: { targetId: PRIYA } })).ok()).toBeTruthy();
  const pr = await as(browser, PRIYA, "/dating/matches");
  const send = await pr.request.post(`/api/chat/${TARUN_PRIYA_CHAT}`, { data: { text: "still there?" } });
  expect(send.status()).toBe(403);
});
