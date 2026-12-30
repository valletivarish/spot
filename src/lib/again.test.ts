import { describe, expect, it } from "vitest";
import { closesAt, mutualPairs, nextGroups, slotsAfter, type Vote } from "./again";
import { pairKey } from "./table";

const T = ["thu", "sun1", "sun2"];
const all = "abcdef".split("");
const v = (id: string, picks: string, times = T, x: Partial<Vote> = {}): Vote => ({ id, picks: picks.split(""), times, company: false, ...x });
const none = new Set<string>();

describe("when", () => {
  it("a Saturday table closes on Tuesday at 8 pm, then offers Thursday and Sunday", () => {
    const close = closesAt(new Date("2027-01-02T19:00:00+05:30"));
    expect(close.toISOString()).toBe(new Date("2027-01-05T20:00:00+05:30").toISOString());
    expect(slotsAfter(close).map((d) => d.toISOString())).toEqual(["2027-01-07T19:00:00+05:30", "2027-01-10T11:00:00+05:30", "2027-01-10T17:00:00+05:30"].map((x) => new Date(x).toISOString()));
  });
  it("always gives three future times and never a Saturday", () => {
    for (let i = 0; i < 14; i++) {
      const close = closesAt(new Date(Date.UTC(2027, 0, 1 + i, 15)));
      const s = slotsAfter(close);
      expect(s).toHaveLength(3);
      for (const x of s) { expect(+x - +close).toBeGreaterThanOrEqual(15 * 36e5); expect(new Date(+x + 5.5 * 36e5).getUTCDay()).not.toBe(6); }
    }
  });
});

describe("who", () => {
  it("counts only picks that go both ways", () => {
    expect(mutualPairs([v("a", "bc"), v("b", "a"), v("c", "b")], none)).toEqual([pairKey("a", "b")]);
    expect(nextGroups([v("a", "bc"), v("b", "ac"), v("c", "a")], T, none)).toEqual([]);
  });
  it("two people are never sent out alone", () => expect(nextGroups([v("a", "b"), v("b", "a")], T, none)).toEqual([]));
  it("takes the biggest group, at a time all of them ticked", () => {
    const g = nextGroups([v("a", "bcd"), v("b", "acd"), v("c", "abd", ["sun1"]), v("d", "abc")], T, none);
    expect(g).toEqual([{ ids: ["a", "b", "c", "d"], time: "sun1" }]);
    expect(nextGroups([v("a", "bcd", ["thu"]), v("b", "acd", ["thu"]), v("c", "abd", ["sun1"]), v("d", "abc", ["thu"])], T, none)).toEqual([{ ids: ["a", "b", "d"], time: "thu" }]);
  });
  it("can split six into two threes", () => expect(nextGroups([v("a", "bc"), v("b", "ac"), v("c", "ab"), v("d", "ef"), v("e", "df"), v("f", "de")], T, none)).toHaveLength(2));
  it("never seats a woman who wants company as the only woman", () => {
    const w = { gender: "female", company: true };
    expect(nextGroups([v("a", "bc", T, w), v("b", "ac"), v("c", "ab")], T, none)).toEqual([]);
    expect(nextGroups([v("a", "bcd", T, w), v("b", "acd", T, { gender: "female" }), v("c", "abd"), v("d", "abc")], T, none)[0].ids).toHaveLength(4);
  });
  it("a block since then wins over any pick", () => {
    const apart = new Set([pairKey("a", "b")]);
    const votes = all.slice(0, 3).map((id) => v(id, all.slice(0, 3).filter((x) => x !== id).join("")));
    expect(mutualPairs(votes, apart)).not.toContain(pairKey("a", "b"));
    expect(nextGroups(votes, T, apart)).toEqual([]);
  });
});
