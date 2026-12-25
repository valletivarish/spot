import { describe, expect, it } from "vitest";
import { firstWeekSteps, isNewcomer, isTenure, NEW_FOR_DAYS } from "./newcomer";

const now = Date.parse("2026-12-20T10:00:00Z");
const daysAgo = (n: number) => new Date(now - n * 864e5);

describe("isNewcomer", () => {
  it("is new for people who just moved or came this year, while the account is young", () => {
    expect(isNewcomer({ cityTenure: "new", createdAt: daysAgo(3) }, now)).toBe(true);
    expect(isNewcomer({ cityTenure: "year", createdAt: daysAgo(30) }, now)).toBe(true);
  });
  it("stops showing after the window, and never for locals or unknowns", () => {
    expect(isNewcomer({ cityTenure: "new", createdAt: daysAgo(NEW_FOR_DAYS + 1) }, now)).toBe(false);
    expect(isNewcomer({ cityTenure: "local", createdAt: daysAgo(1) }, now)).toBe(false);
    expect(isNewcomer({ createdAt: daysAgo(1) }, now)).toBe(false);
    expect(isNewcomer({ cityTenure: "new" }, now)).toBe(false);
  });
});

describe("firstWeekSteps", () => {
  it("ticks each step from the counts", () => {
    const s = firstWeekSteps({ groupsJoined: 1, plansJoined: 0, friendCount: 2 });
    expect(s.map((x) => [x.id, x.done])).toEqual([["group", true], ["plan", false], ["friend", true]]);
  });
});

it("isTenure only accepts the listed options", () => {
  expect(isTenure("new")).toBe(true);
  expect(isTenure("forever")).toBe(false);
});
