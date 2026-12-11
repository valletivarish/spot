import { describe, it, expect } from "vitest";
import { countYourTurn, cleanPrompts, DATING_PROMPTS } from "./dating";

describe("countYourTurn", () => {
  it("counts open convos where the other person spoke last", () => {
    const convos = [
      { lastFrom: "them1" },
      { lastFrom: "me" },
      { lastFrom: "them2", closed: true },
      { lastFrom: null },
      {},
      { lastFrom: "them3" },
    ];
    expect(countYourTurn(convos, "me")).toBe(2);
  });
});

describe("cleanPrompts", () => {
  it("keeps known, unique, answered prompts, max three", () => {
    const [a, b, c, d] = DATING_PROMPTS;
    const out = cleanPrompts([
      { q: a, a: " one " },
      { q: a, a: "dupe" },
      { q: "made up", a: "x" },
      { q: b, a: "" },
      { q: c, a: "three" },
      { q: d, a: "four" },
      { q: DATING_PROMPTS[4], a: "five" },
    ]);
    expect(out).toEqual([{ q: a, a: "one" }, { q: c, a: "three" }, { q: d, a: "four" }]);
  });
});
