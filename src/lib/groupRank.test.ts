import { describe, expect, it } from "vitest";
import { groupReason, groupScore } from "./groupRank";

describe("groupScore", () => {
  it("puts a group your friends are in above one that only matches an interest", () => {
    expect(groupScore({ interest: false, km: 8, friendNames: ["Meera"] })).toBeGreaterThan(groupScore({ interest: true, km: 8, friendNames: [] }));
    expect(groupScore({ interest: true, km: 2, friendNames: ["Meera"] })).toBeGreaterThan(groupScore({ interest: true, km: 2, friendNames: [] }));
  });
  it("lets an interest outweigh being close", () => {
    expect(groupScore({ interest: true, km: 12, friendNames: [] })).toBeGreaterThan(groupScore({ interest: false, km: 0.5, friendNames: [] }));
  });
  it("prefers the nearer of two otherwise equal groups", () => {
    expect(groupScore({ interest: false, km: 2, friendNames: [] })).toBeGreaterThan(groupScore({ interest: false, km: 7, friendNames: [] }));
  });
});

describe("groupReason", () => {
  it("names friends first", () => {
    expect(groupReason({ interest: true, km: 1, friendNames: ["Meera"] }, "Running")).toBe("Meera is in it");
    expect(groupReason({ interest: true, km: 1, friendNames: ["Meera", "Rohit", "Ishita"] }, "Running")).toBe("Meera and 2 friends are in it");
  });
  it("then the interest, then the distance", () => {
    expect(groupReason({ interest: true, km: 3, friendNames: [] }, "Running")).toBe("You're into Running");
    expect(groupReason({ interest: false, km: 3.4, friendNames: [] }, "Running")).toBe("Meets 3.4 km away");
    expect(groupReason({ interest: false, km: 0.4, friendNames: [] }, "Running")).toBe("Meets right by you");
  });
  it("says nothing when there's no good reason", () => {
    expect(groupReason({ interest: false, km: 25, friendNames: [] }, "Running")).toBeNull();
    expect(groupReason({ interest: false, km: null, friendNames: [] }, "Running")).toBeNull();
  });
});
