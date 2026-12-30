import { describe, expect, it } from "vitest";
import { fillSeats, type Candidate } from "./addaFour";

const c = (userId: string, option: number, more: Partial<Candidate> = {}): Candidate => ({ userId, option, taken: false, known: false, ...more });

describe("four answers, four people", () => {
  it("finds one person for each answer you didn't give", () => {
    const four = fillSeats(0, 4, [c("a", 0), c("b", 1), c("b2", 1), c("d", 2), c("e", 3)]);
    expect(four.map((x) => x.userId)).toEqual(["b", "d", "e"]);
  });
  it("prefers people nobody has picked, then people you don't know yet", () => {
    expect(fillSeats(0, 2, [c("taken", 1, { taken: true }), c("friend", 1, { known: true }), c("new", 1)])[0].userId).toBe("new");
    expect(fillSeats(0, 2, [c("taken", 1, { taken: true }), c("friend", 1, { known: true })])[0].userId).toBe("friend");
  });
  it("keeps the people you already had, and leaves a seat open when nobody gave that answer", () => {
    expect(fillSeats(0, 4, [c("x", 1), c("y", 1, { taken: true }), c("z", 3)], ["y"]).map((x) => x.userId)).toEqual(["y", "z"]);
  });
});
