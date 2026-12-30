import { expect, it } from "vitest";
import { nameFrom } from "./placeAt";

it("names a city, a town and a village anywhere in India", () => {
  expect(nameFrom({ suburb: "Vijay Nagar", city: "Indore", state: "Madhya Pradesh", country_code: "in" })).toEqual({ city: "Indore", neighborhood: "Vijay Nagar", state: "Madhya Pradesh", country: "IN" });
  expect(nameFrom({ town: "Miryalaguda", state_district: "Nalgonda District", state: "Telangana", country_code: "in" }).city).toBe("Miryalaguda");
  expect(nameFrom({ village: "Khonoma", county: "Sechü Subdistrict", state_district: "Kohima District", state: "Nagaland", country_code: "in" })).toEqual({ city: "Kohima", neighborhood: "Khonoma", state: "Nagaland", country: "IN" });
});
