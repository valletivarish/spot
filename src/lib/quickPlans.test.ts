import { describe, expect, it } from "vitest";
import { clampPlayers, clock, QUICK_PLANS, quickPlansFor, quickTimes } from "./quickPlans";
import categories from "@/config/categories.json";

describe("quickTimes", () => {
  it("rounds 'in an hour' up to the next half hour", () => {
    const t = quickTimes(new Date(2026, 11, 20, 15, 10));
    expect(t[0].at.getHours()).toBe(16);
    expect(t[0].at.getMinutes()).toBe(30);
    expect(t[0].label).toBe("In an hour · 4:30 pm");
  });
  it("offers this evening only while it's at least two hours off", () => {
    expect(quickTimes(new Date(2026, 11, 20, 15, 0)).map((x) => x.id)).toEqual(["soon", "evening", "morning"]);
    expect(quickTimes(new Date(2026, 11, 20, 17, 30)).map((x) => x.id)).toEqual(["soon", "morning"]);
  });
  it("tomorrow morning is 7 am the next day, even late at night", () => {
    const m = quickTimes(new Date(2026, 11, 31, 23, 50)).at(-1)!.at;
    expect([m.getFullYear(), m.getMonth(), m.getDate(), m.getHours()]).toEqual([2027, 0, 1, 7]);
  });
});

it("every quick plan uses a real category", () => {
  const ids = new Set((categories as { id: string }[]).map((c) => c.id));
  for (const q of QUICK_PLANS) expect(ids.has(q.category)).toBe(true);
});

it("clock and clampPlayers", () => {
  expect(clock(new Date(2026, 0, 1, 0, 5))).toBe("12:05 am");
  expect(clock(new Date(2026, 0, 1, 19, 0))).toBe("7 pm");
  expect(clampPlayers(1)).toBe(2);
  expect(clampPlayers(99)).toBe(30);
});

it("a city's own ideas come first, everyday ones after", () => {
  const m = quickPlansFor("Bombay");
  expect(m[0]).toMatchObject({ title: "Marine Drive sunset walk", city: "Mumbai" });
  expect(m.length).toBe(QUICK_PLANS.length + 2);
  expect(new Set(m.map((q) => q.id)).size).toBe(m.length);
  expect(quickPlansFor("Indore")).toEqual([...QUICK_PLANS]);
});
