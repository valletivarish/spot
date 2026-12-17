import { describe, expect, it } from "vitest";
import { canPost, visibleTo } from "./planChat";

describe("canPost", () => {
  it("follows the host's setting", () => {
    expect(canPost("everyone", false)).toBe(true);
    expect(canPost("host", false)).toBe(false);
    expect(canPost("host", true)).toBe(true);
    expect(canPost("off", true)).toBe(false);
  });
});

describe("visibleTo", () => {
  const none = new Set<string>();
  it("hides people you muted or blocked, and messages you reported", () => {
    expect(visibleTo({ fromId: "a" }, "me", false, new Set(["a"]), none)).toBe(false);
    expect(visibleTo({ fromId: "a" }, "me", false, none, new Set(["a"]))).toBe(false);
    expect(visibleTo({ fromId: "a", reportedBy: ["me"] }, "me", false, none, none)).toBe(false);
  });
  it("hides a heavily reported message from everyone but the host", () => {
    expect(visibleTo({ fromId: "a", hidden: true }, "me", false, none, none)).toBe(false);
    expect(visibleTo({ fromId: "a", hidden: true }, "me", true, none, none)).toBe(true);
  });
  it("always shows your own messages and system notes", () => {
    expect(visibleTo({ fromId: "me", hidden: true }, "me", false, none, none)).toBe(true);
    expect(visibleTo({ system: true }, "me", false, new Set(["x"]), none)).toBe(true);
  });
});
