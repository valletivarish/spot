import { describe, expect, it } from "vitest";
import { isDemoPhone, rollForward } from "./rollForward";

const now = new Date("2026-12-23T06:00:00Z");

describe("rollForward", () => {
  it("keeps the weekday and time, by whole weeks", () => {
    const start = new Date("2026-12-13T13:30:00Z");
    const out = rollForward(start, now);
    expect(out.toISOString()).toBe("2026-12-27T13:30:00.000Z");
    expect(out.getUTCDay()).toBe(start.getUTCDay());
  });
  it("never lands sooner than the lead time", () => {
    // a week ago, 10 minutes from now's clock time: plain +1 week would start in 10 minutes
    const start = new Date("2026-12-16T06:10:00Z");
    expect(rollForward(start, now).toISOString()).toBe("2026-12-30T06:10:00.000Z");
  });
  it("leaves future plans alone", () => {
    const start = new Date("2026-12-24T10:00:00Z");
    expect(rollForward(start, now)).toBe(start);
  });
});

it("isDemoPhone matches only seed numbers", () => {
  expect(isDemoPhone("9000000001")).toBe(true);
  expect(isDemoPhone("9001000012")).toBe(true);
  expect(isDemoPhone("9012345678")).toBe(false);
  expect(isDemoPhone("8123456789")).toBe(false);
  expect(isDemoPhone("900000001")).toBe(false);
  expect(isDemoPhone(undefined)).toBe(false);
});
