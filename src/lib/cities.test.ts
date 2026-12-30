import { describe, expect, it } from "vitest";
import categories from "@/config/categories.json";
import { CITIES, canonicalCity, cityByName, greeting } from "./cities";
import { areasOf, cityNear, distanceKm, landmarksFor, NEIGHBORHOODS } from "./geo";

describe("cityByName / canonicalCity", () => {
  it("maps old names and suburbs to the launch city", () => {
    expect(canonicalCity("Bangalore")).toBe("Bengaluru");
    expect(canonicalCity("Bengaluru Urban")).toBe("Bengaluru");
    expect(canonicalCity("Gurgaon")).toBe("Delhi NCR");
    expect(canonicalCity("New Delhi")).toBe("Delhi NCR");
    expect(canonicalCity("Bombay")).toBe("Mumbai");
    expect(canonicalCity("hyderabad")).toBe("Hyderabad");
  });
  it("keeps a city we don't list, so Spot works anywhere", () => {
    expect(canonicalCity(" Indore ")).toBe("Indore");
    expect(cityByName("Indore")).toBeUndefined();
    expect(canonicalCity(undefined)).toBe("");
  });
});

describe("cityNear", () => {
  it("finds the city from coordinates", () => {
    expect(cityNear({ lat: 28.4595, lng: 77.0266 })?.name).toBe("Delhi NCR"); // Gurugram
    expect(cityNear({ lat: 13.0, lng: 80.26 })?.name).toBe("Chennai");
    expect(cityNear({ lat: 22.7196, lng: 75.8577 })).toBeUndefined(); // Indore
  });
});

describe("catalogue", () => {
  it("has unique area names, and every area and landmark sits inside its city", () => {
    const names = NEIGHBORHOODS.map((n) => n.name);
    expect(new Set(names).size).toBe(names.length);
    for (const c of CITIES) {
      const centre = { lng: c.center[0], lat: c.center[1] };
      for (const [n, lng, lat] of c.areas) expect([n, distanceKm(centre, { lng, lat })! <= c.radiusKm]).toEqual([n, true]);
      for (const [n, lng, lat] of c.landmarks) expect([n, distanceKm(centre, { lng, lat })! <= c.radiusKm]).toEqual([n, true]);
      expect(cityNear(centre)?.id).toBe(c.id);
    }
  });
  it("local plan ideas use real categories", () => {
    const ids = new Set((categories as { id: string }[]).map((c) => c.id));
    for (const c of CITIES) for (const l of c.local) expect([c.id, l.category, ids.has(l.category)]).toEqual([c.id, l.category, true]);
  });
  it("areasOf and landmarksFor", () => {
    expect(areasOf("Bangalore").map((a) => a.name)).toContain("Indiranagar");
    expect(areasOf("Indore")).toEqual([]);
    expect(landmarksFor("Mumbai")[0].name).toBe("Marine Drive");
    expect(landmarksFor("Indore")[0].name).toBe("Hi-Tech City");
  });
});

it("greets in the city's own words", () => {
  expect(greeting("Chennai", "Priya Raman")).toBe("Vanakkam, Priya");
  expect(greeting("Bangalore", "Arjun")).toBe("Namaskara, Arjun");
  expect(greeting("Indore", "Neha", "Madhya Pradesh")).toBe("Namaste, Neha");
  expect(greeting("Madurai", "Kavya", "Tamil Nadu")).toBe("Vanakkam, Kavya");
  expect(greeting("Leh", "Tsering", "Ladakh")).toBe("Julley, Tsering");
  expect(greeting("Kolkata", "")).toBe("Nomoshkar!");
});
