import { describe, expect, it } from "vitest";
import { cleanDetails, cleanFilters, feetInches, inCommon, passesFilters } from "./datingProfile";

describe("cleanDetails", () => {
  it("keeps known values and drops the rest", () => {
    expect(
      cleanDetails({ profession: "doctor", jobTitle: "  Cardiologist   at KIMS ", intent: "long", habits: { diet: "Vegetarian", smoke: "Chain", drink: "Socially" }, languages: ["Telugu", "Klingon", "Telugu"], heightCm: 171.4 }),
    ).toEqual({ profession: "doctor", jobTitle: "Cardiologist at KIMS", intent: "long", habits: { diet: "Vegetarian", drink: "Socially" }, languages: ["Telugu"], heightCm: 171 });
    expect(cleanDetails({ profession: "astronaut", heightCm: 400 })).toEqual({});
  });
});

describe("inCommon", () => {
  const me = { interests: ["badminton", "chai"], details: { intent: "long", languages: ["Telugu", "English"], habits: { diet: "Vegetarian" } } };
  it("leads with shared plans and friends, then the rest", () => {
    const them = { interests: ["badminton"], details: { intent: "long", languages: ["Telugu", "English"], habits: { diet: "Vegetarian" } } };
    expect(inCommon(me, them, { samePlans: ["KBR Park Run"], mutualFriends: 2 })).toEqual([
      "You were both at KBR Park Run",
      "2 friends in common",
      "Both want long-term",
      "Both into badminton",
    ]);
  });
  it("doesn't count English as a shared language", () => {
    expect(inCommon({ details: { languages: ["English"] } }, { details: { languages: ["English"] } })).toEqual([]);
  });
});

describe("filters", () => {
  const f = cleanFilters({ professions: ["doctor", "nope"], nonSmoker: true, maxKm: 10 });
  it("cleans input", () => expect(f).toEqual({ professions: ["doctor"], nonSmoker: true, maxKm: 10 }));
  it("narrows by what people shared, not by what they left blank", () => {
    expect(passesFilters({ details: { profession: "doctor", habits: { smoke: "No" } }, km: 4 }, f)).toBe(true);
    expect(passesFilters({ details: { profession: "software" } }, f)).toBe(false);
    expect(passesFilters({ details: { habits: { smoke: "Yes" } } }, f)).toBe(false);
    expect(passesFilters({ details: {}, km: 22 }, f)).toBe(false);
    expect(passesFilters({ details: {} }, f)).toBe(true);
  });
});

it("shows height in feet", () => expect(feetInches(170)).toBe(`5'7"`));
