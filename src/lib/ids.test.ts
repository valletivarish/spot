import { ObjectId } from "mongodb";
import { expect, it } from "vitest";
import { cleanId } from "./ids";

it("gives one form per id and refuses the rest", () => {
  const id = "6b2e076065dd7aac0893cb41";
  expect(cleanId(id.toUpperCase())).toBe(id);
  expect(cleanId(new ObjectId(id))).toBe(id);
  for (const bad of ["", "abc", "twelve chars", { $ne: 1 }, null, 5]) expect(cleanId(bad)).toBeNull();
});
