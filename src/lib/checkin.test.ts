import { describe, expect, it } from "vitest";
import { checkinVerdict, checkinWindow } from "./checkin";

describe("checkinWindow", () => {
  const start = new Date("2026-12-20T06:00:00Z");
  it("opens 30 minutes early and closes when the plan ends", () => {
    expect(checkinWindow(start, 90, +start - 31 * 60e3)).toBe("early");
    expect(checkinWindow(start, 90, +start - 29 * 60e3)).toBe("open");
    expect(checkinWindow(start, 90, +start + 89 * 60e3)).toBe("open");
    expect(checkinWindow(start, 90, +start + 91 * 60e3)).toBe("over");
  });
});

describe("checkinVerdict", () => {
  const venue = { lat: 17.4258, lng: 78.4048 }; // KBR Park gate
  it("confirms you when you're at the venue", () => {
    expect(checkinVerdict(venue, { lat: 17.4262, lng: 78.4052 })).toMatchObject({ ok: true, confirmed: true });
  });
  it("refuses a check-in from across town", () => {
    expect(checkinVerdict(venue, { lat: 17.4401, lng: 78.3489 })).toMatchObject({ ok: false, confirmed: false });
  });
  it("lets you in without GPS, unconfirmed", () => {
    expect(checkinVerdict(venue, null)).toEqual({ ok: true, confirmed: false, km: null });
  });
});
