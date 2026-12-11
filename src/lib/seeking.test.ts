import { describe, it, expect } from "vitest";
import { seekingOf, wants } from "./utils";

describe("dating preferences", () => {
  it("defaults from gender when unset", () => {
    expect(seekingOf({ gender: "male" })).toBe("women");
    expect(seekingOf({ gender: "female" })).toBe("men");
    expect(seekingOf({})).toBe("everyone");
    expect(seekingOf({ gender: "male", seeking: "men" })).toBe("men");
  });
  it("matches only who each side wants", () => {
    expect(wants({ gender: "male" }, { gender: "female" })).toBe(true);
    expect(wants({ gender: "male" }, { gender: "male" })).toBe(false);
    expect(wants({ seeking: "everyone" }, { gender: "male" })).toBe(true);
  });
});
