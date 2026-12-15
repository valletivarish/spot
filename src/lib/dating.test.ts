import { describe, it, expect } from "vitest";
import { countYourTurn, cleanPrompts, DATING_PROMPTS, datingAgeOf, isJunkName, areaFor } from "./dating";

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
  it("keeps unique, answered prompts (library or own), max three", () => {
    const [a, b, c, d] = DATING_PROMPTS;
    const out = cleanPrompts([
      { q: a, a: " one " },
      { q: a, a: "dupe" },
      { q: "  My own   question ", a: "mine" },
      { q: "no", a: "too short q" },
      { q: b, a: "" },
      { q: c, a: "three" },
      { q: d, a: "four" },
      { q: DATING_PROMPTS[4], a: "five" },
    ]);
    expect(out).toEqual([{ q: a, a: "one" }, { q: "My own question", a: "mine" }, { q: c, a: "three" }]);
  });
});

describe("dating safety helpers", () => {
  it("only makes up ages for seed users", () => {
    expect(datingAgeOf({ age: 30, phone: "8919504427" })).toBe(30);
    expect(datingAgeOf({ phone: "8919504427" })).toBeNull();
    expect(datingAgeOf({ age: null, phone: "8919504427" })).toBeNull();
    const a = datingAgeOf({ phone: "9101000017", avatarSeed: "x" });
    expect(a).toBeGreaterThanOrEqual(22);
    expect(datingAgeOf({ phone: "9000000001", avatarSeed: "tarun" })).not.toBeNull();
  });
  it("spots junk venue names and repeated areas", () => {
    for (const n of ["avavav", "aa", "qwrt", "Qw", "lll"]) expect(isJunkName(n)).toBe(true);
    for (const n of ["Sunrise Café", "Chai Point", "Bao", "Ohri's"]) expect(isJunkName(n)).toBe(false);
    expect(areaFor("Sunrise Café, Sitaphalmandi", "Sitaphalmandi")).toBe("");
    expect(areaFor("Sunrise Café", "Sitaphalmandi")).toBe("Sitaphalmandi");
  });
});
