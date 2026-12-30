import { describe, expect, it } from "vitest";
import { fitScore, pickToday, rankDeck, type FitSignals } from "./datingRank";

const base: FitSignals = { samePlans: 0, mutualFriends: 0, sharedInterests: 0, sharedFilms: 0, addaBoth: 0, addaSame: 0, likesMe: false, attention: 0, sameIntent: false, km: 2, away: false, verified: false, hasPrompts: false, isNew: false };

describe("fitScore", () => {
  it("a shared plan and a friend beat being nearest", () => {
    expect(fitScore({ ...base, km: 8, samePlans: 1, mutualFriends: 1 })).toBeGreaterThan(fitScore({ ...base, km: 0.5 }));
  });
  it("shared interests and intent add up; another city comes last", () => {
    expect(fitScore({ ...base, sharedInterests: 2, sameIntent: true })).toBeGreaterThan(fitScore({ ...base, sharedInterests: 1 }));
    expect(fitScore({ ...base, away: true, sharedInterests: 3 })).toBeLessThan(fitScore({ ...base, km: 14 }));
  });
  it("caps each signal so one thing can't dominate", () => {
    expect(fitScore({ ...base, mutualFriends: 40 })).toBe(fitScore({ ...base, mutualFriends: 3 }));
  });
});

describe("fairness and agreement", () => {
  it("gives people who got fewer yeses this week a better turn", () => {
    expect(fitScore(base)).toBeGreaterThan(fitScore({ ...base, attention: 6 }));
    expect(fitScore({ ...base, attention: 60 })).toBe(fitScore({ ...base, attention: 6 }));
  });
  it("counts agreeing on questions only when there are enough of them", () => {
    expect(fitScore({ ...base, addaBoth: 2, addaSame: 2 })).toBe(fitScore(base));
    expect(fitScore({ ...base, addaBoth: 8, addaSame: 6 })).toBeGreaterThan(fitScore({ ...base, addaBoth: 8, addaSame: 2 }));
  });
});

describe("rankDeck", () => {
  it("orders by score, stable for the same seed", () => {
    const cards = [{ id: "a", s: 10 }, { id: "b", s: 90 }, { id: "c", s: 50 }];
    const r = rankDeck(cards, (c) => c.s, 7).map((c) => c.id);
    expect(r).toEqual(["b", "c", "a"]);
    expect(rankDeck(cards, (c) => c.s, 7)).toEqual(rankDeck(cards, (c) => c.s, 7));
  });
});

describe("pickToday", () => {
  const deck = ["a", "b", "c", "d", "e", "f", "g"];
  it("picks five, and keeps them for the day however often you look", () => {
    const t = pickToday(null, 1, deck, new Set());
    expect(t.ids).toEqual(["a", "b", "c", "d", "e"]);
    expect(pickToday(t, 1, ["g", "f", "c"], new Set(["a", "b"]))).toEqual(t);
    expect(pickToday(t, 2, ["f", "g"], new Set())).toEqual({ day: 2, ids: ["f", "g"] });
  });
  it("tops up when there were fewer, and picks again after new filters without giving extra", () => {
    expect(pickToday({ day: 1, ids: ["a"] }, 1, deck, new Set(["a"])).ids).toEqual(["a", "b", "c", "d", "e"]);
    expect(pickToday({ day: 1, ids: ["a", "b", "c", "d", "e"] }, 1, ["f", "g"], new Set(["a", "b"]), true).ids).toEqual(["a", "b", "f", "g"]);
  });
});
