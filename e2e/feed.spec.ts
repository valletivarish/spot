import { test, expect } from "@playwright/test";
import { as, TARUN } from "./helpers";

test("share your day: tag a moment, post, see it first in the feed", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet");
  await p.getByRole("button", { name: "Share your day" }).first().click();
  const sheet = p.getByRole("dialog", { name: "Share your day" });
  await sheet.getByRole("radio", { name: "Morning" }).click();
  const text = `Cutting chai before work ${Date.now()}`;
  await sheet.getByLabel("Caption").fill(text);
  await sheet.getByRole("button", { name: "Post", exact: true }).click();
  await expect(sheet).toBeHidden();
  const first = p.getByRole("article", { name: /^Post by / }).first();
  await expect(first).toContainText(text);
  await expect(first).toContainText("Morning");

  // posting again right away is refused politely
  const again = await p.request.post("/api/meet/feed", { data: { text: "again" } });
  expect(again.status()).toBe(429);
});

test("like and comment on a post", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet");
  const post = p.getByRole("article", { name: /^Post by / }).nth(1);
  const like = post.getByRole("button", { name: /^(Like|Unlike)$/ });
  const was = await like.getAttribute("aria-pressed");
  await like.click();
  await expect(like).toHaveAttribute("aria-pressed", was === "true" ? "false" : "true");

  await post.getByRole("button", { name: "Comments", exact: true }).click();
  const sheet = p.getByRole("dialog", { name: "Comments" });
  const text = `Where is this ${Date.now()}`;
  await sheet.getByLabel("Add a comment").fill(text);
  await sheet.getByRole("button", { name: "Post comment" }).click();
  await expect(sheet.getByText(text)).toBeVisible();
});

test("stories play and only the one watched turns seen", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet");
  const row = p.getByLabel("Stories");
  const firstStory = row.getByRole("button", { name: /'s day, new$/ }).first();
  const name = (await firstStory.getAttribute("aria-label"))!.replace(/'s day, new$/, "");
  const freshBefore = await row.getByRole("button", { name: /, new$/ }).count();
  // one post or several: the ring only goes once all of theirs have been watched
  const theirs = (await (await p.request.get("/api/meet/feed")).json()).stories.find((s: { name: string }) => s.name === name);
  await firstStory.click();
  await expect(p.getByRole("dialog", { name: `${name}'s day` })).toBeVisible();
  const seen = () => p.evaluate(() => (localStorage.getItem("spot:seen-stories") ?? "").split(",").filter(Boolean).length);
  for (let k = 1; k < theirs.posts.length; k++) {
    await expect.poll(seen).toBe(k);
    await p.keyboard.press("ArrowRight");
  }
  await expect.poll(seen).toBe(theirs.posts.length);
  await p.keyboard.press("Escape");
  await expect(row.getByRole("button", { name: `${name}'s day`, exact: true })).toBeVisible();
  await expect(row.getByRole("button", { name: /, new$/ })).toHaveCount(freshBefore - 1);
});

test("the feed is your city only, and pages without repeats", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet");
  const one = await (await p.request.get("/api/meet/feed")).json();
  expect(one.feed.length).toBeGreaterThan(0);
  expect(one.next).toBeTruthy();
  for (const post of one.feed) expect(JSON.stringify(post)).not.toContain("data:image"); // photos travel by URL
  const two = await (await p.request.get(`/api/meet/feed?cursor=${encodeURIComponent(one.next)}`)).json();
  const ids = [...one.feed, ...two.feed].map((x: { id: string }) => x.id);
  expect(new Set(ids).size).toBe(ids.length);
  const hoods = new Set([...one.feed, ...two.feed].map((x: { neighborhood: string }) => x.neighborhood));
  for (const blr of ["Koramangala", "Indiranagar", "HSR Layout", "Bellandur"]) expect(hoods.has(blr)).toBe(false);
});
