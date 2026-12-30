import { describe, expect, it } from "vitest";
import { cleanThree, threeFor, threeView } from "./firstThree";

describe("three questions", () => {
  it("gives a chat the same three different questions every time", () => {
    const q = threeFor("abc");
    expect(new Set(q.map((x) => x.q)).size).toBe(3);
    expect(threeFor("abc")).toEqual(q);
  });
  it("never shows their answers until yours are in", () => {
    const them = threeView("c", { b: [0, 1, 1] }, "a", "b");
    expect(them).toMatchObject({ mine: null, theirs: null, theyAnswered: true });
    expect(threeView("c", { a: [0, 0, 1], b: [0, 1, 1] }, "a", "b")).toMatchObject({ mine: [0, 0, 1], theirs: [0, 1, 1] });
  });
  it("takes exactly three answers of 0 or 1", () => {
    expect(cleanThree([0, 1, 0])).toEqual([0, 1, 0]);
    for (const x of [null, [0, 1], [0, 1, 2], ["0", 1, 1], [0, 1, 1, 1], { 0: 1 }]) expect(cleanThree(x)).toBeNull();
  });
});
