import { defineConfig, devices } from "@playwright/test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Use whichever headless Chromium is already installed instead of forcing a download
// when @playwright/test and the cached browser builds drift apart.
function installedChromium(): string | undefined {
  if (process.env.PW_CHROMIUM) return process.env.PW_CHROMIUM;
  const cache = path.join(os.homedir(), "Library/Caches/ms-playwright");
  const dir = fs.existsSync(cache) ? fs.readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell-")).sort().pop() : undefined;
  const exe = dir && path.join(cache, dir, "chrome-headless-shell-mac-arm64/chrome-headless-shell");
  return exe && fs.existsSync(exe) ? exe : undefined;
}

// End-to-end flows against the local dev server (`pnpm dev -p 3100`) and local MongoDB.
// Tests sign in through /api/dev/login; the DB is snapshotted before the run and restored after.
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  timeout: 60_000,
  expect: { timeout: 15_000 }, // laptops slow down to save power; a slow page is not a broken one
  workers: 1,
  use: { baseURL: process.env.E2E_BASE ?? "http://localhost:3100", ...devices["iPhone 13"], browserName: "chromium", permissions: ["geolocation"], geolocation: { latitude: 17.4401123, longitude: 78.3489456, accuracy: 20 }, launchOptions: { executablePath: installedChromium() } },
});
