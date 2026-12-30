import { describe, expect, it } from "vitest";
import { between, eveningById, eveningsFor, isEvening, nextAt, type EveningVenue } from "./evenings";

const NOW = Date.UTC(2026, 11, 30, 6); // a Wednesday, 11:30 am in India
const a = { id: "a", interests: ["board-games", "movie"], neighborhood: "Gachibowli", city: "Hyderabad" };
const b = { id: "b", interests: ["board-games", "running"], neighborhood: "Banjara Hills", city: "Hyderabad" };
const cafe: EveningVenue = { businessId: "x", name: "Corner Cafe", area: "Jubilee Hills", kind: "cafe", at: { lat: 17.43, lng: 78.4 } };

describe("evenings", () => {
  it("starts with something you both like, and offers three different ones", () => {
    const e = eveningsFor(a, b, [], NOW);
    expect(e).toHaveLength(3);
    expect(e[0].id).toBe("boardgame");
    expect(new Set(e.map((x) => x.at)).size).toBe(3);
  });
  it("is the same three for both people", () => {
    expect(eveningsFor(a, b, [], NOW).map((x) => x.id)).toEqual(eveningsFor(b, a, [], NOW).map((x) => x.id));
  });
  it("puts the one they already said yes to first", () => {
    expect(eveningsFor(a, b, [], NOW, "music")[0].id).toBe("music");
  });
  it("is always ahead, with notice, within the days the planner offers", () => {
    for (let h = 0; h < 24 * 7; h++) {
      const now = NOW + h * 3600e3;
      for (const e of eveningsFor(a, b, [], now)) {
        const gap = +new Date(e.at!) - now;
        expect(gap).toBeGreaterThanOrEqual(18 * 3600e3);
        expect(gap).toBeLessThan(8 * 864e5);
      }
    }
    expect(nextAt("sat-eve", NOW).toISOString()).toBe("2027-01-02T13:00:00.000Z"); // Saturday 6:30 pm in India
  });
  it("suggests an area between the two, and a place on Spot only if it's close", () => {
    expect(between(a, b).area).not.toBe("");
    expect(eveningById("phones", a, b, [cafe], NOW)!.venue?.name).toBe("Corner Cafe");
    expect(eveningById("phones", a, b, [{ ...cafe, at: { lat: 12.97, lng: 77.6 } }], NOW)!.venue).toBeNull();
    expect(eveningById("phones", a, b, [{ ...cafe, at: null }], NOW)!.venue).toBeNull();
  });
  it("names no day or place for people in different cities, and copes with areas it doesn't know", () => {
    expect(eveningsFor(a, { ...b, city: "Pune", neighborhood: "Baner" }, [cafe], NOW).every((e) => e.at === null && !e.venue && !e.area)).toBe(true);
    expect(between({ ...a, neighborhood: "Nearby" }, { ...b, neighborhood: "Nearby" }).area).toBe("");
    expect(between({ ...a, city: "Karimnagar", neighborhood: "Mukarampura" }, { ...b, city: "Karimnagar", neighborhood: "Kothirampur" }).area).toBe("Mukarampura");
  });
  it("knows its own ids only", () => {
    expect(isEvening("chai")).toBe(true);
    for (const x of ["", "nope", null, 3, { $ne: 1 }]) expect(isEvening(x)).toBe(false);
  });
});
