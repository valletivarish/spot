import { describe, expect, it } from "vitest";
import { overlaps } from "./clash";

const at = (h: number, m = 0) => Date.UTC(2026, 11, 20, h, m);

describe("overlaps", () => {
  it("catches a plan that starts inside another", () => {
    expect(overlaps(at(7), 90, at(8), 60)).toBe(true);
  });
  it("catches one plan sitting fully inside another", () => {
    expect(overlaps(at(6), 300, at(8), 60)).toBe(true);
  });
  it("catches the same start time", () => {
    expect(overlaps(at(19), 60, at(19), 60)).toBe(true);
  });
  it("lets back-to-back plans through", () => {
    expect(overlaps(at(7), 60, at(8), 60)).toBe(false);
    expect(overlaps(at(8), 60, at(7), 60)).toBe(false);
  });
  it("lets plans on different times of the day through", () => {
    expect(overlaps(at(6), 60, at(19), 90)).toBe(false);
  });
});
