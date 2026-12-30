import { describe, expect, it } from "vitest";
import { insideApp, refused } from "./locate";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36";
const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1";

describe("location refused", () => {
  it("gives real browsers the steps to switch it on", () => {
    for (const ua of [CHROME, SAFARI, CHROME.replace("Safari/537.36", "Safari/537.36 Edg/156.0.0.0")]) expect(refused(ua)).toBe("denied");
  });
  it("sends people inside another app to a real browser", () => {
    expect(refused(CHROME.replace("Chrome/", "Claude/20.1 Chrome/"))).toBe("inside");
    expect(insideApp("Mozilla/5.0 (Linux; Android 15; Pixel 9 Build/AP3A; wv) AppleWebKit/537.36 Chrome/156.0.0.0 Mobile Safari/537.36")).toBe(true);
    expect(insideApp(SAFARI.replace("Safari/604.1", "Instagram 350.0"))).toBe(true);
  });
});
