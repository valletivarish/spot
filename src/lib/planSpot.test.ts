import { expect, it } from "vitest";
import { pretty } from "./categoryLabel";
import { neighborhoodByName } from "./geo";
import { pickedSpot, pinSpot, roughSpot, venueSpot } from "./planSpot";

const host = (lng: number, lat: number) => ({ type: "Point", coordinates: [lng, lat] });

it("never puts a plan where the host is standing", () => {
  const madhapur = neighborhoodByName("Madhapur")!.center;
  expect(roughSpot("Madhapur", "Hyderabad", host(78.35123, 17.44321))?.coordinates).toEqual(madhapur);
  // an area we don't know: the nearest one we do, then the city, then rounded
  expect(roughSpot("My lane", "Hyderabad", host(78.35123, 17.44321))?.coordinates).toEqual(neighborhoodByName("Gachibowli")!.center);
  expect(roughSpot("", "Hyderabad", undefined)?.coordinates).toEqual([78.4867, 17.385]);
  const [lng, lat] = roughSpot("", "Indore", host(75.85771, 22.71964))!.coordinates;
  expect([lng.toFixed(2), lat.toFixed(2)]).toEqual(["75.86", "22.72"]);
  expect(roughSpot("", "Indore", undefined)).toBeNull();
});

it("hides where the host stood in older plans with no venue", () => {
  const old = { venueName: "", neighborhood: "Madhapur", city: "Hyderabad", location: host(78.35123, 17.44321) };
  expect(venueSpot(old)).toBeNull();
  expect(pinSpot(old)).toEqual({ lng: 78.3915, lat: 17.4483 });
  expect(venueSpot({ ...old, venueName: "Turf Town" })).toEqual({ lng: 78.35123, lat: 17.44321 });
  expect(pinSpot({ ...old, location: null })).toBeNull();
  // Miyapur isn't an area we know: its plans stay near it, not in the middle of the city
  expect(roughSpot("Miyapur", "Hyderabad", host(78.35, 17.497))?.coordinates).not.toEqual([78.4867, 17.385]);
});

it("takes coordinates only with a venue name", () => {
  expect(pickedSpot("Turf Town", 17.44, 78.35)?.coordinates).toEqual([78.35, 17.44]);
  expect(pickedSpot("", 17.44, 78.35)).toBeNull();
  expect(pickedSpot("Turf Town", null, null)).toBeNull();
  expect(pickedSpot("Turf Town", 170, 78)).toBeNull();
});

it("labels any category, even a broken row", () => {
  expect(pretty("box-cricket")).toMatch(/cricket/i);
  expect(pretty("kite-flying")).toBe("Kite Flying");
  for (const bad of [{ $gt: "" }, null, undefined, 7]) expect(pretty(bad)).toBe("Other");
});
