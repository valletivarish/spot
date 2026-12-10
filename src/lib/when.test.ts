import { describe, expect, it } from "vitest";
import { whenLabel, dayBucket, groupByDay } from "./when";

// Wed 10 Dec 2026, 18:00 local
const now = new Date(2026, 11, 10, 18, 0);
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);

describe("whenLabel", () => {
  it("live while running", () => expect(whenLabel(at(10, 17, 30), 90, now)).toEqual({ label: "Live now", tone: "live" }));
  it("ended after duration", () => expect(whenLabel(at(10, 15), 90, now).tone).toBe("past"));
  it("minutes when under an hour", () => expect(whenLabel(at(10, 18, 40), 90, now).label).toBe("Starts in 40 min"));
  it("hours and minutes when under 3h", () => expect(whenLabel(at(10, 19, 30), 90, now).label).toBe("Starts in 1h 30m"));
  it("carries 60 minutes into the hour", () => expect(whenLabel(new Date(+at(10, 20) - 1000), 90, now).label).toBe("Starts in 2h"));
  it("tonight for later this evening", () => expect(whenLabel(at(10, 22), 90, now)).toEqual({ label: "Tonight 10 pm", tone: "today" }));
  it("tomorrow", () => expect(whenLabel(at(11, 7, 15), 90, now).label).toBe("Tomorrow 7:15 am"));
});

describe("dayBucket / groupByDay", () => {
  it("names today and tomorrow", () => {
    expect(dayBucket(at(10, 22), now)).toBe("Today");
    expect(dayBucket(at(11, 9), now)).toBe("Tomorrow");
  });
  it("groups consecutive items per day", () => {
    const g = groupByDay([at(10, 20), at(10, 21), at(11, 8), at(13, 6)], (d) => d, now);
    expect(g.map((x) => [x.day, x.items.length])).toEqual([["Today", 2], ["Tomorrow", 1], [dayBucket(at(13, 6), now), 1]]);
  });
});
