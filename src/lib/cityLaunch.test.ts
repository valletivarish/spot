import { expect, it } from "vitest";
import { cityPulse, FOUNDING_LIMIT, inviteText } from "./cityLaunch";

it("the first hundred in a city are founding members", () => {
  expect(cityPulse("Pune", 40, 1, 12).founding).toBe(true);
  expect(cityPulse("Pune", 400, 9, FOUNDING_LIMIT).founding).toBe(true);
  expect(cityPulse("Pune", 400, 9, FOUNDING_LIMIT + 1).founding).toBe(false);
  expect(cityPulse("Pune", 400, 9, 0).founding).toBe(false);
});

it("a city is starting while it's short on people or plans", () => {
  expect(cityPulse("Pune", 40, 20, 3).starting).toBe(true);
  expect(cityPulse("Pune", 900, 2, 300).starting).toBe(true);
  expect(cityPulse("Hyderabad", 900, 40, 300).starting).toBe(false);
});

it("invite text names the city and carries the link", () => {
  expect(inviteText("Kochi", "https://x.test/welcome")).toContain("Kochi");
  expect(inviteText("", "https://x.test/welcome")).toMatch(/our city.*https:\/\/x\.test\/welcome$/);
});
