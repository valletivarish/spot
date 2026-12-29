import { expect, it } from "vitest";
import { womenOnlyBlock } from "./womenOnly";

const now = Date.UTC(2026, 11, 29);
const ago = (days: number) => new Date(now - days * 864e5);

it("opens women-only things to women, and makes a changed gender wait 30 days", () => {
  expect(womenOnlyBlock({ gender: "female" }, now)).toBeNull();
  expect(womenOnlyBlock({ gender: "female", genderChangedAt: ago(31) }, now)).toBeNull();
  expect(womenOnlyBlock({ gender: "female", genderChangedAt: ago(1) }, now)).toMatch(/from 27 January/);
  expect(womenOnlyBlock({ gender: "female", genderChangedAt: "junk" }, now)).toMatch(/30 days/);
  for (const gender of ["male", "nonbinary", undefined]) expect(womenOnlyBlock({ gender, genderChangedAt: ago(90) }, now)).toMatch(/women only/);
});
