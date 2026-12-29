import { describe, expect, it } from "vitest";
import { canAnswer, canShow } from "./datingEligible";
import { genderChange } from "./datingAccess";

const base = { name: "A", age: 28, datingJoinedAt: new Date(), datingPhotoIds: ["p"], city: "Hyderabad" };
const me = { ...base, _id: "me", gender: "male" };
const her = { ...base, _id: "her", gender: "female" };
const none = new Set<string>();

describe("canShow", () => {
  it("shows two people who want each other", () => expect(canShow(me, her, none)).toBe(true));
  it("keeps out anyone the deck wouldn't show", () => {
    for (const x of [
      { seeking: "women" }, { gender: "male" }, { datingOff: true }, { datingJoinedAt: undefined }, { age: 17 }, { age: undefined },
      { age: 50 }, { name: " " }, { datingPhotoIds: [] }, { closedIds: ["me"] }, { _id: "me" },
    ]) expect([x, canShow(me, { ...her, ...x }, none)]).toEqual([x, false]);
    expect(canShow(me, her, new Set(["her"]))).toBe(false);
    expect(canShow({ ...me, closedIds: ["her"] }, her, none)).toBe(false);
    expect(canShow({ ...me, datingScope: "city", city: "Pune" }, her, none)).toBe(false);
  });
});

it("a like can still be answered after preferences change, but not once paused or ended", () => {
  expect(canAnswer({ ...me, datingAge: [40, 45] }, { ...her, seeking: "women" }, none)).toBe(true);
  expect(canAnswer(me, { ...her, datingOff: true }, none)).toBe(false);
  expect(canAnswer(me, { ...her, closedIds: ["me"] }, none)).toBe(false);
});

it("dates a gender change, but not a first choice or the same answer", () => {
  expect(genderChange({ gender: "unspecified" }, "female")).toEqual({});
  expect(genderChange({}, "female")).toEqual({});
  expect(genderChange({ gender: "male" }, "male")).toEqual({});
  expect(genderChange({ gender: "male" }, "female")).toHaveProperty("genderChangedAt");
  // going through "unspecified" doesn't turn the next one into a first choice
  expect(genderChange({ gender: "male" }, "unspecified")).toHaveProperty("genderChangedAt");
  expect(genderChange({ gender: "unspecified", genderChangedAt: new Date(0) }, "female")).toHaveProperty("genderChangedAt");
});
