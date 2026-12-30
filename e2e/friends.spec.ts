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
  // on some weekdays the first free plan overlaps one Tarun already has, and the app rightly won't let him join it
  let open: Plan | undefined;
  for (const x of plans.filter((y) => +new Date(y.startAt) > Date.now() && !y.imIn && (y.spotsLeft ?? 1) > 0))
    if (!open && !(await (await p.request.get(`/api/meet/plans/${x.id}`)).json()).joinBlock) open = x;
  expect(open, "an upcoming plan with a free spot").toBeTruthy();
  await p.goto(`/meet/plans/${open!.id}`, { waitUntil: "networkidle" });
  await p.getByRole("button", { name: /Save my spot/ }).click();
  await expect(p.getByText("You're in").first()).toBeVisible();
  await p.reload({ waitUntil: "networkidle" });
  await expect(p.getByText("You're in").first()).toBeVisible();
});

test("the old board link lands on the Home feed", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet/nearby?tab=board");
  await expect(p).toHaveURL(/\/meet$/);
});

test("switch to Dating and back", async ({ browser }) => {
  const p = await as(browser, TARUN, "/meet");
  await p.getByRole("tab", { name: "Dating" }).click();
  await p.waitForURL(/\/dating$/, { timeout: 10_000 });
  // taps don't count while the full-screen animation is still covering the button
  await expect(async () => {
    await p.getByRole("tab", { name: "Friends" }).click();
    await p.waitForURL(/\/meet$/, { timeout: 2_000 });
  }).toPass({ timeout: 10_000 });
});
