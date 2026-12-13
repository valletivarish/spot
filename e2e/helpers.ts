import type { Browser, Page } from "@playwright/test";
import { MongoClient } from "mongodb";

export const TARUN = "6a1d9074b5f1f0c166316043";
export const PRIYA = "6a1d9074b5f1f0c166316045";
export const TARUN_PRIYA_CHAT = "6a242810b357cd3cfbf801b6";

/** A signed-in page for a seeded user, with the Next dev badge hidden (it covers the bottom-left corner). */
export async function as(browser: Browser, userId: string, to: string): Promise<Page> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.addInitScript(() =>
    addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = "nextjs-portal{display:none!important}";
      document.head.append(s);
    })
  );
  await page.goto(`/api/dev/login?u=${userId}&to=${encodeURIComponent(to)}`, { waitUntil: "networkidle" });
  return page;
}

export async function db<T>(fn: (d: ReturnType<MongoClient["db"]>) => Promise<T>): Promise<T> {
  const c = await MongoClient.connect(process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017");
  try {
    return await fn(c.db(process.env.MONGODB_DB ?? "spot"));
  } finally {
    await c.close();
  }
}
