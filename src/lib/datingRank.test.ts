import { describe, expect, it } from "vitest";
import { FALLBACK_IDEA, firstDateIdea, fitScore, rankDeck, type FitSignals } from "./datingRank";

const base: FitSignals = { samePlans: 0, mutualFriends: 0, sharedInterests: 0, sameIntent: false, km: 2, away: false, verified: false, hasPrompts: false, isNew: false };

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

describe("rankDeck", () => {
  it("orders by score, stable for the same seed", () => {
    const cards = [{ id: "a", s: 10 }, { id: "b", s: 90 }, { id: "c", s: 50 }];
    const r = rankDeck(cards, (c) => c.s, 7).map((c) => c.id);
    expect(r).toEqual(["b", "c", "a"]);
    expect(rankDeck(cards, (c) => c.s, 7)).toEqual(rankDeck(cards, (c) => c.s, 7));
  });
});

describe("firstDateIdea", () => {
  it("uses a shared interest, else coffee", () => {
    expect(firstDateIdea(["running", "box-cricket"], ["box-cricket"]).because).toBe("box-cricket");
    expect(firstDateIdea(["running"], ["movie"]).idea).toBe(FALLBACK_IDEA);
  });
});
