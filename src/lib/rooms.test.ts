import { describe, it, expect } from "vitest";
import { groupRooms, placesLabel } from "./rooms";

describe("groupRooms", () => {
  it("merges rooms with the same name, showing the busiest room's own count", () => {
    const g = groupRooms([
      { id: "a", title: "Newcomers", topic: "", neighborhood: "Hitech City", live: 18 },
      { id: "b", title: "Newcomers", topic: "", neighborhood: "HSR Layout", live: 20 },
      { id: "c", title: "Weekend trek ideas", topic: "", neighborhood: "Kondapur", live: 5 },
    ]);
    expect(g.map((r) => [r.id, r.live, r.places])).toEqual([
      ["b", 20, ["HSR Layout", "Hitech City"]],
      ["c", 5, ["Kondapur"]],
    ]);
  });
  it("labels places", () => {
    expect(placesLabel(["A", "B", "C", "D"])).toBe("A, B and 2 more");
  });
});
