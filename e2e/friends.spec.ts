import { test, expect } from "@playwright/test";
import { as, TARUN } from "./helpers";

test("every Friends tab opens without errors", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet");
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  for (const label of ["Plans", "Nearby", "Inbox", "Home"]) {
    await p.locator("nav[data-tabbar]").getByRole("link", { name: label }).click();
    await p.waitForLoadState("networkidle");
  }
  await expect(p).toHaveURL(/\/meet$/);
  expect(errors).toEqual([]);
});

test("join a plan, and it stays joined after reload", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet/plans");
  type Plan = { id: string; startAt: string; imIn?: boolean; spotsLeft?: number };
  const { plans } = (await (await p.request.get("/api/meet/plans")).json()) as { plans: Plan[] };
  const open = plans.find((x) => +new Date(x.startAt) > Date.now() && !x.imIn && (x.spotsLeft ?? 1) > 0);
  expect(open, "an upcoming plan with a free spot").toBeTruthy();
  await p.goto(`/meet/plans/${open!.id}`, { waitUntil: "networkidle" });
  await p.getByRole("button", { name: /Save my spot/ }).click();
  await expect(p.getByText("You're in").first()).toBeVisible();
  await p.reload({ waitUntil: "networkidle" });
  await expect(p.getByText("You're in").first()).toBeVisible();
});

test("post on the board", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet/nearby?tab=board");
  const text = `Morning chai at the corner stall ${Date.now()}`;
  await p.getByPlaceholder("What is happening near you?").fill(text);
  await p.getByRole("button", { name: "Post", exact: true }).click();
  await expect(p.getByText(text)).toBeVisible();
});

test("switch to Dating and back", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet");
  await p.getByRole("button", { name: /Dating/ }).first().click();
  await p.waitForURL(/\/dating$/, { timeout: 10_000 });
  await p.locator("nav[data-tabbar]").getByRole("button", { name: /Friends/ }).or(p.getByRole("button", { name: /Friends/ })).first().click();
  await p.waitForURL(/\/meet$/, { timeout: 10_000 });
});
