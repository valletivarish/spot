import { describe, expect, it } from "vitest";
import { distanceKm, latLngOf, roughKm, toPoint } from "./geo";

describe("latLngOf", () => {
  it("reads GeoJSON points", () => {
    expect(latLngOf({ type: "Point", coordinates: [78.35, 17.44] })).toEqual({ lat: 17.44, lng: 78.35 });
  });
  it("reads the older { lat, lng } shape", () => {
    expect(latLngOf({ lat: 17.44, lng: 78.35 })).toEqual({ lat: 17.44, lng: 78.35 });
  });
  it("gives null for nothing usable", () => {
    expect(latLngOf(undefined)).toBeNull();
    expect(latLngOf({ coordinates: ["a", 1] })).toBeNull();
  });
  it("round-trips through toPoint", () => {
    expect(latLngOf(toPoint({ lat: 17.4, lng: 78.4 }))).toEqual({ lat: 17.4, lng: 78.4 });
  });
});

describe("distanceKm", () => {
  it("measures Gachibowli to Charminar at roughly 15 km", () => {
    const km = distanceKm({ lat: 17.4401, lng: 78.3489 }, { lat: 17.3616, lng: 78.4747 })!;
    expect(km).toBeGreaterThan(14);
    expect(km).toBeLessThan(17);
  });
  it("is zero for the same place", () => {
    expect(distanceKm({ lat: 17.4, lng: 78.4 }, { lat: 17.4, lng: 78.4 })).toBe(0);
  });
});

describe("roughKm", () => {
  const home = { lat: 17.4401, lng: 78.3489 };
  it("gives whole km, never less than 1, and null when unknown", () => {
    expect(roughKm(home, home)).toBe(1);
    expect(roughKm(home, null)).toBeNull();
    const far = roughKm(home, { lat: 17.3616, lng: 78.4747 })!;
    expect(Number.isInteger(far) && far > 12 && far < 19).toBe(true);
  });
  it("answers the same for everywhere in a square, wherever you ask from", () => {
    // both points sit in the same square
    const near = { lat: 17.43, lng: 78.345 };
    for (let i = 0; i < 200; i++) {
      const from = { lat: 17.3 + (i % 20) * 0.013, lng: 78.2 + i * 0.0017 };
      expect(roughKm(from, near)).toBe(roughKm(from, home));
    }
  });
});

describe("nearestNeighborhood", () => {
  it("names the closest known area", async () => {
    const { nearestNeighborhood } = await import("./geo");
    expect(nearestNeighborhood({ lat: 17.4215, lng: 78.3291 })?.name).toBe("Gachibowli");
    expect(nearestNeighborhood({ lat: 17.3618, lng: 78.4749 })?.name).toBe("Charminar");
  });
  it("knows areas in every launch city", async () => {
    const { nearestNeighborhood } = await import("./geo");
    expect(nearestNeighborhood({ lat: 12.936, lng: 77.625 })?.name).toBe("Koramangala");
    expect(nearestNeighborhood({ lat: 19.06, lng: 72.84 })?.name).toBe("Bandra");
  });
  it("names nothing when you're far from all of them", async () => {
    const { nearestNeighborhood } = await import("./geo");
    // Indore: Spot works there by distance, we just don't name its areas yet
    expect(nearestNeighborhood({ lat: 22.7196, lng: 75.8577 })).toBeUndefined();
  });
});

describe("placeName", () => {
  it("drops the old 'Nearby' stand-in", async () => {
    const { placeName } = await import("./geo");
    expect(placeName("Nearby")).toBe("");
    expect(placeName(undefined)).toBe("");
    expect(placeName(" Kondapur ")).toBe("Kondapur");
  });
});
