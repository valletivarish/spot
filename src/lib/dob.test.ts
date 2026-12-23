import { describe, expect, it } from "vitest";
import { ageOf, ageOn, dobLabel, dobProblem, parseDob, shownBirthday } from "./dob";

const now = new Date("2026-12-24T12:00:00+05:30");
describe("date of birth", () => {
  it("takes only real dates", () => {
    expect(parseDob("2000-02-29")).toBe("2000-02-29");
    for (const bad of ["2001-02-29", "2000-13-01", "2000-1-1", "", null, 20000101, { $gt: "" }]) expect(parseDob(bad)).toBeNull();
  });
  it("turns a year older on the birthday, in India", () => {
    expect(ageOn("2008-12-24", now)).toBe(18);
    expect(ageOn("2008-12-25", now)).toBe(17);
    expect(ageOn("2008-12-25", new Date("2026-12-24T19:00:00Z"))).toBe(18); // already the 25th here
  });
  it("keeps under 18s out", () => {
    expect(dobProblem("2008-12-25", now)).toMatch(/18/);
    expect(dobProblem("2008-12-24", now)).toBeNull();
    expect(dobProblem("1899-01-01", now)).toMatch(/year/);
    expect(dobProblem("2030-01-01", now)).toMatch(/year/);
  });
  it("shows others the day and month, only on a public account", () => {
    expect(shownBirthday({ dob: "1999-03-14", privacy: "public" })).toBe("14 March");
    expect(shownBirthday({ dob: "1999-03-14", privacy: "private" })).toBeNull();
    expect(shownBirthday({ dob: "1999-03-14" })).toBeNull();
    expect(dobLabel("1999-03-14")).toBe("14 March 1999");
  });
  it("wins over an age typed earlier", () => {
    expect(ageOf({ age: 40, dob: "2000-01-01" })).toBeLessThan(40);
    expect(ageOf({ age: 40 })).toBe(40);
    expect(ageOf({})).toBeNull();
  });
});
