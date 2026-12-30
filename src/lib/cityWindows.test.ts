import { describe, expect, it } from "vitest";
import { litWindows, momentAt, plansLine, WINDOWS } from "./cityWindows";

const at = (h: number) => momentAt(new Date(2026, 11, 30, h));

describe("city windows", () => {
  it("follows the hour", () => {
    expect([4, 5, 8, 9, 15, 16, 18, 19, 23, 0].map(at)).toEqual(["night", "morning", "morning", "day", "day", "evening", "evening", "night", "night", "night"]);
  });
  it("lights exactly one window for each plan, and a new plan never moves the others", () => {
    for (let n = 0; n <= WINDOWS.length; n++) {
      const lit = litWindows(n);
      expect(lit.size).toBe(n);
      if (n) for (const w of litWindows(n - 1)) expect(lit.has(w)).toBe(true);
    }
    expect(litWindows(500).size).toBe(WINDOWS.length);
    expect(litWindows(-1).size).toBe(0);
  });
  it("says what the lights mean", () => {
    expect(plansLine(0)).toMatch(/first/);
    expect(plansLine(1)).toBe("1 window lit, 1 plan near you");
    expect(plansLine(40)).toBe("40+ windows lit, 40+ plans near you");
  });
});
